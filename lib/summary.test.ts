import { expect, test } from "bun:test";
import { buildRingkasan, skalaSumbu } from "./summary";
import type { Jenis, TargetBulan, Transaksi } from "./types";

const tx = (id: number, kategoriId: number, kategori: string, jenis: Jenis, jumlah: number): Transaksi =>
  ({ id, tanggal: "2026-10-01", keterangan: kategori, jumlah, kategoriId, kategori, jenis, strukId: null });
const target = (kategoriId: number, nama: string, batasJumlah: number): TargetBulan => ({ kategoriId, nama, batasJumlah });

test("summarises the October mockup", () => {
  const r = buildRingkasan(
    [
      tx(1, 9, "Gaji", "pemasukan", 12_000_000), tx(2, 10, "Lainnya", "pemasukan", 500_000),
      tx(3, 6, "Kesehatan", "pengeluaran", 650_000), tx(4, 1, "Makanan", "pengeluaran", 2_000_000),
      tx(5, 1, "Makanan", "pengeluaran", 180_000), tx(6, 2, "Transportasi", "pengeluaran", 1_150_000),
      tx(7, 3, "Belanja", "pengeluaran", 1_320_000), tx(8, 4, "Tagihan", "pengeluaran", 1_895_000),
      tx(9, 5, "Hiburan", "pengeluaran", 650_000),
    ],
    [
      target(1, "Makanan", 2_500_000), target(2, "Transportasi", 1_000_000), target(3, "Belanja", 1_500_000),
      target(4, "Tagihan", 2_000_000), target(5, "Hiburan", 800_000), target(6, "Kesehatan", 700_000),
    ],
  );
  expect(r).toMatchObject({ pemasukan: 12_500_000, pengeluaran: 7_845_000, saldo: 4_655_000, jumlahPemasukan: 2 });
  expect(r.persenPengeluaran).toBeCloseTo(62.76, 2);
  expect(r.perKategori.map((k) => k.kategoriId)).toEqual([1, 2, 3, 4, 5, 6]);
  expect(r.perKategori[0]).toEqual({ kategoriId: 1, nama: "Makanan", realisasi: 2_180_000, target: 2_500_000, selisih: 320_000 });
  expect(r.perKategori[1].selisih).toBe(-150_000);
});

test("an empty month is all zeros", () => {
  expect(buildRingkasan([], [])).toEqual(
    { pemasukan: 0, pengeluaran: 0, saldo: 0, jumlahPemasukan: 0, persenPengeluaran: null, perKategori: [] });
});

test("no income gives no percentage, no target gives no selisih", () => {
  const r = buildRingkasan([tx(1, 1, "Makanan", "pengeluaran", 1000)], []);
  expect(r.persenPengeluaran).toBeNull();
  expect(r.perKategori).toEqual([{ kategoriId: 1, nama: "Makanan", realisasi: 1000, target: null, selisih: null }]);
});

test("a target without spending is fully remaining", () => {
  expect(buildRingkasan([], [target(2, "Transportasi", 1000)]).perKategori).toEqual(
    [{ kategoriId: 2, nama: "Transportasi", realisasi: 0, target: 1000, selisih: 1000 }]);
});

test("axis scale", () => {
  expect(skalaSumbu(2_500_000)).toEqual({ ticks: [0, 1_000_000, 2_000_000], atas: 2_500_000 });
  expect(skalaSumbu(12_000_000).ticks).toEqual([0, 5_000_000, 10_000_000]);
  expect(skalaSumbu(0)).toEqual({ ticks: [0], atas: 1 });
});
