import { beforeEach, expect, mock, test } from "bun:test";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { db } from "../db";
import { createStruk, createTransaksi, getKategori, getTransaksiBulan } from "../lib/queries";
import type { TransaksiInput } from "../lib/validate";

const refresh = mock(() => {});
mock.module("next/cache", () => ({ refresh }));
const { hapusTransaksi, simpanTransaksi } = await import("./actions");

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
