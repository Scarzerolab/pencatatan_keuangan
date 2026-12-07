export type Jenis = "pengeluaran" | "pemasukan";
export type Kategori = { id: number; nama: string; jenis: Jenis };
export type Transaksi = {
  id: number; tanggal: string; keterangan: string; jumlah: number;
  kategoriId: number; kategori: string; jenis: Jenis; strukId: number | null;
};
export type TargetBulan = { kategoriId: number; nama: string; batasJumlah: number };
export type HasilBaca = {
  tanggal: string; keterangan: string; kategoriId: number | null; jenis: Jenis;
  jumlah: number | null; jumlahPerluDicek: boolean;
  terbaca: { tanggal: boolean; keterangan: boolean; jumlah: boolean };
};
export type ActionResult =
  | { ok: true }
  | { ok: false; errors: Partial<Record<"tanggal" | "keterangan" | "jumlah" | "kategoriId" | "form", string>> };
