"use server";

import { unlink } from "node:fs/promises";
import { refresh } from "next/cache";
import { parseRupiahInput } from "../lib/money";
import { createTransaksi, deleteTransaksi, getKategori, updateTransaksi } from "../lib/queries";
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
