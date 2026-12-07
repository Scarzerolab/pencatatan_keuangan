import type { TargetBulan, Transaksi } from "./types";

type BarisKategori = { kategoriId: number; nama: string; realisasi: number; target: number | null; selisih: number | null };

export type Ringkasan = {
  pemasukan: number; pengeluaran: number; saldo: number; jumlahPemasukan: number;
  persenPengeluaran: number | null; perKategori: BarisKategori[];
};

export function buildRingkasan(transaksi: Transaksi[], target: TargetBulan[]): Ringkasan {
  const perKategori = new Map<number, BarisKategori>(target.map((t) => [t.kategoriId,
    { kategoriId: t.kategoriId, nama: t.nama, realisasi: 0, target: t.batasJumlah, selisih: t.batasJumlah }]));
  let pemasukan = 0;
  let pengeluaran = 0;
  let jumlahPemasukan = 0;

  for (const t of transaksi) {
    if (t.jenis === "pemasukan") {
      pemasukan += t.jumlah;
      jumlahPemasukan++;
      continue;
    }
    pengeluaran += t.jumlah;
    const baris = perKategori.get(t.kategoriId)
      ?? { kategoriId: t.kategoriId, nama: t.kategori, realisasi: 0, target: null, selisih: null };
    baris.realisasi += t.jumlah;
    if (baris.target !== null) baris.selisih = baris.target - baris.realisasi;
    perKategori.set(t.kategoriId, baris);
  }

  return {
    pemasukan,
    pengeluaran,
    saldo: pemasukan - pengeluaran,
    jumlahPemasukan,
    persenPengeluaran: pemasukan ? (pengeluaran / pemasukan) * 100 : null,
    perKategori: [...perKategori.values()].sort((a, b) => a.kategoriId - b.kategoriId),
  };
}

export function skalaSumbu(max: number): { ticks: number[]; atas: number } {
  if (max <= 0) return { ticks: [0], atas: 1 };
  let pangkat = 1;
  while (max / (5 * pangkat) > 4) pangkat *= 10;
  const step = [1, 2, 5].map((m) => m * pangkat).find((s) => max / s <= 4)!;
  return { ticks: Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step), atas: max };
}
