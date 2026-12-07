import type { Jenis } from "./types";

const angka = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 1 });

export const formatRupiah = (n: number): string => `${n < 0 ? "– " : ""}Rp ${angka(Math.abs(n))}`;

export const formatBertanda = (n: number, jenis: Jenis): string =>
  `${jenis === "pemasukan" ? "+" : "–"} ${formatRupiah(n)}`;

export function formatSingkat(n: number): string {
  if (n >= 1_000_000) return `${angka(n / 1_000_000)} jt`;
  if (n >= 1_000) return `${angka(n / 1_000)} rb`;
  return angka(n);
}

export function parseRupiahInput(s: string): number | null {
  const teks = s.trim();
  if (teks.startsWith("-")) return null;
  const n = Number(teks.replace(/[.,]\d{1,2}$/, "").replace(/\D/g, ""));
  return n > 0 ? n : null;
}
