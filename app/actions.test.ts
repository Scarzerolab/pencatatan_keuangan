import { beforeEach, expect, mock, test } from "bun:test";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { db } from "../db";
import { createStruk, createTransaksi, getKategori, getTargetBulan, getTransaksiBulan } from "../lib/queries";
import type { TransaksiInput } from "../lib/validate";

const refresh = mock(() => {});
mock.module("next/cache", () => ({ refresh }));
const { batalkanStruk, hapusTransaksi, simpanTarget, simpanTransaksi } = await import("./actions");

let sah: TransaksiInput;
beforeEach(async () => {
  await db.execute(sql`truncate transaksi, target_anggaran, struk`);
  refresh.mockClear();
  const [makanan] = await getKategori();
  sah = { tanggal: "2026-10-05", keterangan: "Makan siang", jumlah: 25000, kategoriId: makanan.id };
});

const kirim = (input: unknown) => simpanTransaksi(input as TransaksiInput);
const bulanIni = () => getTransaksiBulan("2026-10");

test("creates then updates a transaction and refreshes", async () => {
  expect(await simpanTransaksi(sah)).toEqual({ ok: true });
  const [baris] = await bulanIni();
  expect(await simpanTransaksi({ ...sah, id: baris.id, jumlah: 30000 })).toEqual({ ok: true });
  expect((await bulanIni()).map((t) => t.jumlah)).toEqual([30000]);
  expect(refresh).toHaveBeenCalledTimes(2);
});

test("returns field errors without saving", async () => {
  expect(await simpanTransaksi({ ...sah, keterangan: " ", jumlah: null, kategoriId: null })).toEqual({
    ok: false,
    errors: { keterangan: "Keterangan wajib diisi.", jumlah: "Jumlah harus lebih dari 0.", kategoriId: "Pilih kategori." },
  });
  expect(await bulanIni()).toEqual([]);
  expect(refresh).not.toHaveBeenCalled();
});

test.each([[null], [undefined], ["abc"], [5], [[]]])("never throws on input %p", async (input) => {
  expect(await kirim(input)).toMatchObject({ ok: false, errors: { tanggal: "Tanggal tidak valid." } });
});

test("never throws on wrongly typed fields", async () => {
  expect(await kirim({ tanggal: 20261005, keterangan: { a: 1 }, jumlah: {}, kategoriId: "1", strukId: "x" })).toEqual({
    ok: false,
    errors: {
      tanggal: "Tanggal tidak valid.", keterangan: "Keterangan wajib diisi.",
      jumlah: "Jumlah harus lebih dari 0.", kategoriId: "Pilih kategori.",
    },
  });
});

test("coerces a Rupiah string amount", async () => {
  expect(await kirim({ ...sah, jumlah: "Rp 487.500" })).toEqual({ ok: true });
  expect((await bulanIni())[0].jumlah).toBe(487500);
});

test.each(["1", 0, -1, 1.5, 2 ** 31])("rejects id %p instead of creating a new row", async (id) => {
  expect(await kirim({ ...sah, id })).toEqual({ ok: false, errors: { form: "Transaksi tidak ditemukan." } });
  expect(await bulanIni()).toEqual([]);
});

test("reports an update of a transaction that no longer exists", async () => {
  expect(await simpanTransaksi({ ...sah, id: 999999 })).toEqual({ ok: false, errors: { form: "Transaksi tidak ditemukan." } });
});

test("turns a database failure into a form error", async () => {
  const log = console.error;
  console.error = () => {};
  const hasil = await simpanTransaksi({ ...sah, strukId: 999999 });
  console.error = log;
  expect(hasil).toEqual({ ok: false, errors: { form: "Transaksi gagal disimpan. Coba lagi." } });
});

test("hapusTransaksi deletes the row and its receipt file", async () => {
  const lokasiFile = join(mkdtempSync(join(tmpdir(), "struk-")), "a.jpg");
  writeFileSync(lokasiFile, "x");
  const strukId = await createStruk({ namaFile: "a.jpg", tipeFile: "jpg", ukuranByte: 1, lokasiFile });
  const id = await createTransaksi({ ...sah, strukId });
  expect(await hapusTransaksi(id)).toEqual({ ok: true });
  expect(await bulanIni()).toEqual([]);
  expect(existsSync(lokasiFile)).toBe(false);
  expect(refresh).toHaveBeenCalledTimes(1);
});

test("hapusTransaksi rejects a bad id", async () => {
  expect(await hapusTransaksi("1; drop table" as unknown as number)).toEqual(
    { ok: false, errors: { form: "Transaksi tidak ditemukan." } });
});

type Target = Parameters<typeof simpanTarget>[1];
const kirimTarget = (bulan: unknown, target: unknown) => simpanTarget(bulan as string, target as Target);
const targetOktober = async () => (await getTargetBulan("2026-10")).map((t) => [t.nama, t.batasJumlah]);

test("simpanTarget saves, clears with null and refreshes", async () => {
  const [a, b] = await getKategori();
  expect(await simpanTarget("2026-10", [{ kategoriId: a.id, batasJumlah: 500000 }, { kategoriId: b.id, batasJumlah: null }]))
    .toEqual({ ok: true });
  expect(await targetOktober()).toEqual([["Makanan", 500000]]);
  expect(await simpanTarget("2026-10", [{ kategoriId: a.id, batasJumlah: null }])).toEqual({ ok: true });
  expect(await targetOktober()).toEqual([]);
  expect(refresh).toHaveBeenCalledTimes(2);
});

test("simpanTarget coerces a Rupiah string", async () => {
  expect(await kirimTarget("2026-10", [{ kategoriId: sah.kategoriId, batasJumlah: "Rp 2.000.000" }])).toEqual({ ok: true });
  expect(await targetOktober()).toEqual([["Makanan", 2000000]]);
});

test.each([[0], [-5], [1.5], [Number.NaN], [1_000_000_000_001], ["abc"], [""], [undefined], [{}]])(
  "simpanTarget rejects amount %p and keeps the stored target", async (batasJumlah) => {
    await simpanTarget("2026-10", [{ kategoriId: sah.kategoriId!, batasJumlah: 700000 }]);
    refresh.mockClear();
    expect(await kirimTarget("2026-10", [{ kategoriId: sah.kategoriId, batasJumlah }]))
      .toEqual({ ok: false, errors: { form: "Target harus lebih dari 0." } });
    expect(await targetOktober()).toEqual([["Makanan", 700000]]);
    expect(refresh).not.toHaveBeenCalled();
  });

test("simpanTarget saves nothing when one amount is invalid", async () => {
  const [a, b] = await getKategori();
  await kirimTarget("2026-10", [{ kategoriId: a.id, batasJumlah: 1000 }, { kategoriId: b.id, batasJumlah: 0 }]);
  expect(await targetOktober()).toEqual([]);
});

test.each([["2026-13"], ["abc"], ["0000-01"], [""], [null], [202610]])("simpanTarget rejects bulan %p", async (bulan) => {
  expect(await kirimTarget(bulan, [])).toEqual({ ok: false, errors: { form: "Bulan tidak valid." } });
});

test("simpanTarget never throws on a malformed list and only accepts pengeluaran categories", async () => {
  const gaji = (await getKategori()).find((k) => k.jenis === "pemasukan")!;
  const gagal = { ok: false, errors: { form: "Target gagal disimpan. Coba lagi." } };
  for (const target of [null, "x", [null], [{ kategoriId: "1", batasJumlah: 5 }], [{ kategoriId: 999999, batasJumlah: 5 }], [{ kategoriId: gaji.id, batasJumlah: 5 }]])
    expect(await kirimTarget("2026-10", target)).toEqual(gagal);
  expect(await targetOktober()).toEqual([]);
});

test("batalkanStruk removes an unsaved receipt but keeps a saved one", async () => {
  const folder = mkdtempSync(join(tmpdir(), "struk-"));
  const buat = async (nama: string) => {
    const lokasiFile = join(folder, nama);
    writeFileSync(lokasiFile, "x");
    return { lokasiFile, id: await createStruk({ namaFile: nama, tipeFile: "jpg", ukuranByte: 1, lokasiFile }) };
  };
  const belum = await buat("belum.jpg");
  const sudah = await buat("sudah.jpg");
  await createTransaksi({ ...sah, strukId: sudah.id });
  await batalkanStruk(belum.id);
  await batalkanStruk(sudah.id);
  await batalkanStruk("x" as unknown as number);
  expect([existsSync(belum.lokasiFile), existsSync(sudah.lokasiFile)]).toEqual([false, true]);
});
