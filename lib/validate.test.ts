import { expect, test } from "bun:test";
import type { Kategori } from "./types";
import { validasiTransaksi, type TransaksiInput } from "./validate";

const kategori: Kategori[] = [{ id: 1, nama: "Makanan", jenis: "pengeluaran" }];
const sah: TransaksiInput = { tanggal: "2026-10-30", keterangan: "Makan siang", jumlah: 25000, kategoriId: 1 };
const cek = (ubah: Partial<TransaksiInput>) => validasiTransaksi({ ...sah, ...ubah }, kategori);

test("accepts a valid input", () => {
  expect(cek({})).toEqual({});
  expect(cek({ jumlah: 1_000_000_000_000, keterangan: "x".repeat(200) })).toEqual({});
});

test.each(["", "30/10/2026", "2026-02-30", "2026-13-01", "0000-01-01"])("rejects tanggal %p", (tanggal) => {
  expect(cek({ tanggal })).toEqual({ tanggal: "Tanggal tidak valid." });
});

test("rejects an empty or too long keterangan", () => {
  expect(cek({ keterangan: "   " })).toEqual({ keterangan: "Keterangan wajib diisi." });
  expect(cek({ keterangan: "x".repeat(201) })).toEqual({ keterangan: "Keterangan maksimal 200 karakter." });
});

test.each([null, 0, -5, 1.5, Number.NaN, 1_000_000_000_001])("rejects jumlah %p", (jumlah) => {
  expect(cek({ jumlah })).toEqual({ jumlah: "Jumlah harus lebih dari 0." });
});

test("rejects a missing or unknown kategori", () => {
  expect(cek({ kategoriId: null })).toEqual({ kategoriId: "Pilih kategori." });
  expect(cek({ kategoriId: 99 })).toEqual({ kategoriId: "Pilih kategori." });
});
