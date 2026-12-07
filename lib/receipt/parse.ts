import type { HasilBaca, Kategori } from "../types";

type Riwayat = { keterangan: string; kategoriId: number }[];

const LABEL = [
  /grand\s*tota./i,
  /total\s*(transaksi|bayar|belanja)/i,
  /nominal/i,
  /^idr\b/i,
  /(?<!sub\s*)\btota.(?!\w)/i,
];
const BUKAN_TOTAL = /sub\s*tota|dpp|pb1|ppn|pajak|service|biaya\s*admin|tunai|kembali|diskon|hemat|qris|no\.?\s*ref|npwp|\bid\b/i;
const ANGKA = /(?<![\d.,])(\d{1,3}(?:\s?[.,]\s?\d{3})+|\d{4,9})(?!\d)/;

const BULAN = [
  "januari january jan", "februari february pebruari feb", "maret march mar", "april apr", "mei may", "juni june jun",
  "juli july jul", "agustus august agu agt ags aug", "september sept sep", "oktober october okt oct",
  "november nopember nov", "desember december des dec",
].map((nama) => nama.split(" "));
const TANGGAL = /\b(\d{1,2})(?:\s+([a-z]+)\.?\s+|[/-](\d{1,2})[/-])(\d{4})\b/gi;

const TOKO = ["Indomaret", "Alfamart", "Alfamidi", "Superindo", "Hypermart", "Lawson", "FamilyMart"];

const KATA_KUNCI: Record<string, string[]> = {
  Makanan: ["warung", "resto", "rumah makan", "cafe", "kopi", "coffee", "bakso", "mie", "sate", "padang", "kfc", "mcd", "starbucks"],
  Belanja: ["indomaret", "alfamart", "alfamidi", "superindo", "hypermart", "tokopedia", "shopee"],
  Transportasi: ["gojek", "grab", "pertamina", "shell", "parkir", "tol", "krl", "mrt"],
  Perjalanan: ["agoda", "traveloka", "tiket\\.com", "hotel", "airbnb"],
  Kesehatan: ["apotek", "apotik", "klinik", "rumah sakit", "kimia farma"],
  Tagihan: ["pln", "indihome", "bpjs", "pdam", "telkomsel", "xl", "pulsa"],
  Hiburan: ["bioskop", "xxi", "cgv", "netflix", "spotify"],
};

const baris = (teks: string) => teks.split("\n").map((b) => b.trim()).filter(Boolean);

export function cariJumlah(teks: string): number | null {
  const semua = baris(teks);
  const angka = (potongan = "") => Number(ANGKA.exec(potongan)?.[1].replace(/\D/g, "") ?? 0);

  for (const label of LABEL) {
    for (const [i, isi] of semua.entries()) {
      const cocok = label.exec(isi);
      if (!cocok || BUKAN_TOTAL.test(isi)) continue;
      const berikut = semua[i + 1];
      const jumlah = angka(isi.slice(cocok.index + cocok[0].length))
        || (berikut && !BUKAN_TOTAL.test(berikut) ? angka(berikut) : 0);
      if (jumlah) return jumlah;
    }
  }
  return null;
}

export function cariTanggal(teks: string): string | null {
  for (const [, hari, nama, nomor, tahun] of teks.matchAll(TANGGAL)) {
    const bulan = nama ? BULAN.findIndex((b) => b.includes(nama.toLowerCase())) + 1 : Number(nomor);
    const iso = `${tahun}-${String(bulan).padStart(2, "0")}-${hari.padStart(2, "0")}`;
    const waktu = new Date(`${iso}T00:00:00Z`);
    if (!Number.isNaN(waktu.getTime()) && waktu.toISOString().startsWith(iso)) return iso;
  }
  return null;
}

export function cariToko(teks: string): string | null {
  const semua = baris(teks);
  const tujuan = semua.findIndex((b) => /^(to|tujuan)$/i.test(b));
  const nama = tujuan < 0 ? undefined : semua[tujuan + 1];
  if (nama && !/^(from|sumber dana)$/i.test(nama)) return nama.slice(0, 200);
  return TOKO.find((toko) => new RegExp(`\\b${toko}\\b`, "i").test(teks)) ?? null;
}

export function tebakKategori(keterangan: string, kategori: Kategori[], riwayat: Riwayat): number | null {
  const kunci = keterangan.trim().toLowerCase();
  if (!kunci) return null;
  const pengeluaran = kategori.filter((k) => k.jenis === "pengeluaran");

  const pernah = riwayat.find((r) => r.keterangan.trim().toLowerCase() === kunci);
  if (pernah && pengeluaran.some((k) => k.id === pernah.kategoriId)) return pernah.kategoriId;

  const nama = Object.keys(KATA_KUNCI).find((n) => new RegExp(`\\b(${KATA_KUNCI[n].join("|")})\\b`).test(kunci));
  return pengeluaran.find((k) => k.nama === nama)?.id ?? null;
}

const pertama = <T>(teks: string[], cari: (t: string) => T | null, syarat: (v: T) => boolean = () => true): T | null => {
  for (const t of teks) {
    const hasil = cari(t);
    if (hasil !== null && syarat(hasil)) return hasil;
  }
  return null;
};

export function parseReceipt(teks: string[], ctx: { hariIni: string; kategori: Kategori[]; riwayat: Riwayat }): HasilBaca {
  const suara = new Map<number, number>();
  for (const jumlah of teks.map(cariJumlah))
    if (jumlah !== null) suara.set(jumlah, (suara.get(jumlah) ?? 0) + 1);
  const [jumlah, terbanyak] = [...suara].reduce<[number | null, number]>((a, b) => (b[1] > a[1] ? b : a), [null, 0]);

  const batasLama = new Date(Date.parse(`${ctx.hariIni}T00:00:00Z`) - 60 * 86_400_000).toISOString().slice(0, 10);
  const tanggal = pertama(teks, cariTanggal, (t) => t >= batasLama && t <= ctx.hariIni);
  const keterangan = pertama(teks, cariToko) ?? "";

  return {
    tanggal: tanggal ?? ctx.hariIni,
    keterangan,
    kategoriId: tebakKategori(keterangan, ctx.kategori, ctx.riwayat),
    jenis: "pengeluaran",
    jumlah,
    jumlahPerluDicek: terbanyak < 2 || suara.size > 1,
    terbaca: { tanggal: tanggal !== null, keterangan: keterangan !== "", jumlah: jumlah !== null },
  };
}
