import type { ActionResult, Kategori } from "./types";

export type TransaksiInput = {
  tanggal: string; keterangan: string; jumlah: number | null; kategoriId: number | null; strukId?: number | null;
};

function tanggalSah(iso: string): boolean {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(iso)) return false;
  const waktu = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(waktu.getTime()) && waktu.toISOString().startsWith(iso);
}

export function validasiTransaksi(input: TransaksiInput, kategori: Kategori[]): Extract<ActionResult, { ok: false }>["errors"] {
  const errors: Extract<ActionResult, { ok: false }>["errors"] = {};
  const keterangan = input.keterangan.trim();
  const { jumlah } = input;

  if (!tanggalSah(input.tanggal)) errors.tanggal = "Tanggal tidak valid.";
  if (!keterangan) errors.keterangan = "Keterangan wajib diisi.";
  else if (keterangan.length > 200) errors.keterangan = "Keterangan maksimal 200 karakter.";
  if (jumlah === null || !Number.isInteger(jumlah) || jumlah <= 0 || jumlah > 1_000_000_000_000)
    errors.jumlah = "Jumlah harus lebih dari 0.";
  if (!kategori.some((k) => k.id === input.kategoriId)) errors.kategoriId = "Pilih kategori.";

  return errors;
}
