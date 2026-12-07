"use server";

import { unlink } from "node:fs/promises";
import { refresh } from "next/cache";
import { parseBulan } from "../lib/date";
import { parseRupiahInput } from "../lib/money";
import { createTransaksi, deleteStruk, deleteTransaksi, getKategori, simpanTargetBulan, updateTransaksi } from "../lib/queries";
import type { ActionResult } from "../lib/types";
import { validasiTransaksi, type TransaksiInput } from "../lib/validate";

const teks = (v: unknown) => (typeof v === "string" ? v : "");
const nomorId = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v > 0 && v < 2 ** 31 ? v : null);
const gagal = (form: string): ActionResult => ({ ok: false, errors: { form } });
const TIDAK_ADA = "Transaksi tidak ditemukan.";

export async function simpanTransaksi(input: TransaksiInput & { id?: number }): Promise<ActionResult> {
  const mentah = Object(input) as Record<string, unknown>;
  const id = nomorId(mentah.id);
  if (mentah.id !== undefined && id === null) return gagal(TIDAK_ADA);
  const isian: TransaksiInput = {
    tanggal: teks(mentah.tanggal),
    keterangan: teks(mentah.keterangan),
    jumlah: typeof mentah.jumlah === "number" ? mentah.jumlah : parseRupiahInput(teks(mentah.jumlah)),
    kategoriId: nomorId(mentah.kategoriId),
    strukId: nomorId(mentah.strukId),
  };

  try {
    const errors = validasiTransaksi(isian, await getKategori());
    if (Object.keys(errors).length) return { ok: false, errors };
    if (id === null) await createTransaksi(isian);
    else if (!(await updateTransaksi(id, isian))) return gagal(TIDAK_ADA);
  } catch (galat) {
    console.error(galat);
    return gagal("Transaksi gagal disimpan. Coba lagi.");
  }
  refresh();
  return { ok: true };
}

export async function hapusTransaksi(id: number): Promise<ActionResult> {
  const nomor = nomorId(id);
  if (nomor === null) return gagal(TIDAK_ADA);
  try {
    const { lokasiFile } = await deleteTransaksi(nomor);
    if (lokasiFile) await unlink(lokasiFile).catch(console.error);
  } catch (galat) {
    console.error(galat);
    return gagal("Transaksi gagal dihapus. Coba lagi.");
  }
  refresh();
  return { ok: true };
}

const batas = (v: unknown) => {
  if (v === null) return null;
  const n = typeof v === "string" ? parseRupiahInput(v) : v;
  return typeof n === "number" && Number.isInteger(n) && n > 0 && n <= 1_000_000_000_000 ? n : undefined;
};

export async function simpanTarget(bulan: string, target: { kategoriId: number; batasJumlah: number | null }[]): Promise<ActionResult> {
  if (typeof bulan !== "string" || parseBulan(bulan, "") !== bulan || !bulan) return gagal("Bulan tidak valid.");
  const GAGAL = "Target gagal disimpan. Coba lagi.";
  if (!Array.isArray(target)) return gagal(GAGAL);

  try {
    const pengeluaran = new Set((await getKategori()).filter((k) => k.jenis === "pengeluaran").map((k) => k.id));
    const isian: Parameters<typeof simpanTargetBulan>[1] = [];
    for (const mentah of target.map((t) => Object(t) as Record<string, unknown>)) {
      const kategoriId = nomorId(mentah.kategoriId);
      if (kategoriId === null || !pengeluaran.has(kategoriId)) return gagal(GAGAL);
      const batasJumlah = batas(mentah.batasJumlah);
      if (batasJumlah === undefined) return gagal("Target harus lebih dari 0.");
      isian.push({ kategoriId, batasJumlah });
    }
    await simpanTargetBulan(bulan, isian);
  } catch (galat) {
    console.error(galat);
    return gagal(GAGAL);
  }
  refresh();
  return { ok: true };
}

export async function batalkanStruk(strukId: number): Promise<void> {
  const nomor = nomorId(strukId);
  if (nomor === null) return;
  try {
    const berkas = await deleteStruk(nomor);
    if (berkas) await unlink(berkas.lokasiFile);
  } catch (galat) {
    console.error(galat);
  }
}
