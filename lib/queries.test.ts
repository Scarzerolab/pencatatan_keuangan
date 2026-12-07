import { beforeEach, expect, test } from "bun:test";
import { eq, sql } from "drizzle-orm";
import { db } from "../db";
import { struk, transaksi } from "../db/schema";
import {
  createStruk, createTransaksi, deleteStruk, deleteTransaksi, getKategori, getRiwayatKategori,
  getTargetBulan, getTransaksiBulan, hapusStrukBelumDisimpan, setHasilStruk, simpanTargetBulan, updateTransaksi,
} from "./queries";
import type { HasilBaca } from "./types";

beforeEach(async () => {
  await db.execute(sql`truncate transaksi, target_anggaran, struk`);
});

const tx = (tanggal: string, keterangan = "x", kategoriId = 0) =>
  getKategori().then((k) => ({ tanggal, keterangan, jumlah: 1000, kategoriId: kategoriId || k[0].id }));
const buatStruk = (lokasiFile = "uploads/a.jpg") =>
  createStruk({ namaFile: "a.jpg", tipeFile: "jpg", ukuranByte: 10, lokasiFile });
const semuaStruk = () => db.select().from(struk);

test("getKategori is ordered by id", async () => {
  const rows = await getKategori();
  expect(rows).toHaveLength(10);
  expect(rows.map((r) => r.id)).toEqual(rows.map((r) => r.id).toSorted((a, b) => a - b));
});

test("getTransaksiBulan returns one month, newest first, with kategori joined", async () => {
  for (const tanggal of ["2026-09-30", "2026-10-01", "2026-10-31", "2026-11-01"])
    await createTransaksi(await tx(tanggal));
  const rows = await getTransaksiBulan("2026-10");
  expect(rows.map((r) => r.tanggal)).toEqual(["2026-10-31", "2026-10-01"]);
  expect(rows[0]).toMatchObject({ kategori: "Makanan", jenis: "pengeluaran", jumlah: 1000, strukId: null });
});

test("a struk can become only one transaction", async () => {
  const strukId = await buatStruk();
  await createTransaksi({ ...(await tx("2026-10-01")), strukId });
  expect((await semuaStruk())[0].status).toBe("disimpan");
  await expect(createTransaksi({ ...(await tx("2026-10-02")), strukId })).rejects.toThrow();
  expect(await getTransaksiBulan("2026-10")).toHaveLength(1);
});

test("updateTransaksi changes the fields, keeps the struk and bumps diubah_pada", async () => {
  const strukId = await buatStruk();
  const id = await createTransaksi({ ...(await tx("2026-10-01")), strukId });
  const [lama] = await db.select().from(transaksi).where(eq(transaksi.id, id));
  await Bun.sleep(5);
  await updateTransaksi(id, { ...(await tx("2026-11-02", "  baru  ")), jumlah: 2000 });
  const [baru] = await db.select().from(transaksi).where(eq(transaksi.id, id));
  expect(baru).toMatchObject({ tanggal: "2026-11-02", keterangan: "baru", jumlah: 2000, strukId });
  expect(baru.diubahPada.getTime()).toBeGreaterThan(lama.diubahPada.getTime());
});

test("deleteTransaksi removes the struk row and returns its file", async () => {
  const strukId = await buatStruk("uploads/b.jpg");
  const id = await createTransaksi({ ...(await tx("2026-10-01")), strukId });
  expect(await deleteTransaksi(id)).toEqual({ lokasiFile: "uploads/b.jpg" });
  expect(await semuaStruk()).toEqual([]);
  expect(await getTransaksiBulan("2026-10")).toEqual([]);
});

test("deleteTransaksi of a manual transaction returns no file", async () => {
  const id = await createTransaksi(await tx("2026-10-01"));
  expect(await deleteTransaksi(id)).toEqual({ lokasiFile: null });
});

test("simpanTargetBulan upserts, deletes on null and leaves other months", async () => {
  const [{ id: kategoriId }] = await getKategori();
  await simpanTargetBulan("2026-11", [{ kategoriId, batasJumlah: 100000 }]);
  await simpanTargetBulan("2026-10", [{ kategoriId, batasJumlah: 500000 }]);
  await simpanTargetBulan("2026-10", [{ kategoriId, batasJumlah: 700000 }]);
  expect(await getTargetBulan("2026-10")).toEqual([{ kategoriId, nama: "Makanan", batasJumlah: 700000 }]);
  await simpanTargetBulan("2026-10", [{ kategoriId, batasJumlah: null }]);
  expect(await getTargetBulan("2026-10")).toEqual([]);
  expect(await getTargetBulan("2026-11")).toHaveLength(1);
});

test("getRiwayatKategori keeps the newest category per keterangan, ignoring case", async () => {
  const [a, b] = await getKategori();
  await createTransaksi(await tx("2026-10-02", "Indomaret", a.id));
  await createTransaksi(await tx("2026-10-01", "INDOMARET", b.id));
  expect(await getRiwayatKategori()).toEqual([{ keterangan: "indomaret", kategoriId: b.id }]);
});

test("setHasilStruk stores the result and marks it ready", async () => {
  const id = await buatStruk();
  const hasil: HasilBaca = {
    tanggal: "2026-10-01", keterangan: "x", kategoriId: null, jenis: "pengeluaran",
    jumlah: 5, jumlahPerluDicek: false, terbaca: { tanggal: true, keterangan: true, jumlah: true },
  };
  await setHasilStruk(id, hasil);
  expect((await semuaStruk())[0]).toMatchObject({ status: "siap_diperiksa", hasilBaca: hasil });
});

test("deleteStruk removes only unsaved rows", async () => {
  const belum = await buatStruk("uploads/c.jpg");
  const sudah = await buatStruk("uploads/d.jpg");
  await createTransaksi({ ...(await tx("2026-10-01")), strukId: sudah });
  expect(await deleteStruk(belum)).toEqual({ lokasiFile: "uploads/c.jpg" });
  expect(await deleteStruk(sudah)).toBeNull();
  expect(await semuaStruk()).toHaveLength(1);
});

test("hapusStrukBelumDisimpan removes only old unsaved rows", async () => {
  const lama = await buatStruk("uploads/lama.jpg");
  const baru = await buatStruk("uploads/baru.jpg");
  const tersimpan = await buatStruk("uploads/simpan.jpg");
  await createTransaksi({ ...(await tx("2026-10-01")), strukId: tersimpan });
  await db.execute(sql`update struk set diunggah_pada = now() - interval '2 days' where id in (${lama}, ${tersimpan})`);
  await setHasilStruk(lama, {} as HasilBaca);
  expect(await hapusStrukBelumDisimpan(new Date(Date.now() - 86_400_000))).toEqual(["uploads/lama.jpg"]);
  expect((await semuaStruk()).map((s) => s.id).toSorted((a, b) => a - b)).toEqual([baru, tersimpan]);
});
