import { and, asc, desc, eq, gte, lt, ne, sql } from "drizzle-orm";
import { db } from "../db";
import { kategori, struk, targetAnggaran, transaksi } from "../db/schema";
import { rentangBulan } from "./date";
import type { HasilBaca, Kategori, TargetBulan, Transaksi } from "./types";
import type { TransaksiInput } from "./validate";

const isian = (input: TransaksiInput) => ({
  tanggal: input.tanggal,
  keterangan: input.keterangan.trim(),
  jumlah: input.jumlah!,
  kategoriId: input.kategoriId!,
});

export const getKategori = (): Promise<Kategori[]> => db.select().from(kategori).orderBy(asc(kategori.id));

export function getTransaksiBulan(bulan: string): Promise<Transaksi[]> {
  const { awal, akhir } = rentangBulan(bulan);
  return db
    .select({
      id: transaksi.id, tanggal: transaksi.tanggal, keterangan: transaksi.keterangan, jumlah: transaksi.jumlah,
      kategoriId: transaksi.kategoriId, kategori: kategori.nama, jenis: kategori.jenis, strukId: transaksi.strukId,
    })
    .from(transaksi)
    .innerJoin(kategori, eq(transaksi.kategoriId, kategori.id))
    .where(and(gte(transaksi.tanggal, awal), lt(transaksi.tanggal, akhir)))
    .orderBy(desc(transaksi.tanggal), desc(transaksi.id));
}

export const getTargetBulan = (bulan: string): Promise<TargetBulan[]> =>
  db
    .select({ kategoriId: targetAnggaran.kategoriId, nama: kategori.nama, batasJumlah: targetAnggaran.batasJumlah })
    .from(targetAnggaran)
    .innerJoin(kategori, eq(targetAnggaran.kategoriId, kategori.id))
    .where(eq(targetAnggaran.bulan, rentangBulan(bulan).awal))
    .orderBy(asc(targetAnggaran.kategoriId));

export function getRiwayatKategori(): Promise<{ keterangan: string; kategoriId: number }[]> {
  const kunci = sql<string>`lower(${transaksi.keterangan})`;
  return db
    .selectDistinctOn([kunci], { keterangan: kunci, kategoriId: transaksi.kategoriId })
    .from(transaksi)
    .orderBy(kunci, desc(transaksi.diubahPada), desc(transaksi.id));
}

export const createTransaksi = (input: TransaksiInput): Promise<number> =>
  db.transaction(async (trx) => {
    const strukId = input.strukId ?? null;
    if (strukId !== null) await trx.update(struk).set({ status: "disimpan" }).where(eq(struk.id, strukId));
    const [{ id }] = await trx.insert(transaksi).values({ ...isian(input), strukId }).returning({ id: transaksi.id });
    return id;
  });

export async function updateTransaksi(id: number, input: TransaksiInput): Promise<boolean> {
  const rows = await db.update(transaksi).set(isian(input)).where(eq(transaksi.id, id)).returning({ id: transaksi.id });
  return rows.length > 0;
}

export const deleteTransaksi = (id: number): Promise<{ lokasiFile: string | null }> =>
  db.transaction(async (trx) => {
    const [hapus] = await trx.delete(transaksi).where(eq(transaksi.id, id)).returning({ strukId: transaksi.strukId });
    if (!hapus?.strukId) return { lokasiFile: null };
    const [berkas] = await trx.delete(struk).where(eq(struk.id, hapus.strukId)).returning({ lokasiFile: struk.lokasiFile });
    return { lokasiFile: berkas?.lokasiFile ?? null };
  });

export async function simpanTargetBulan(bulan: string, target: { kategoriId: number; batasJumlah: number | null }[]): Promise<void> {
  const { awal } = rentangBulan(bulan);
  await db.transaction(async (trx) => {
    for (const { kategoriId, batasJumlah } of target) {
      if (batasJumlah === null)
        await trx.delete(targetAnggaran).where(and(eq(targetAnggaran.kategoriId, kategoriId), eq(targetAnggaran.bulan, awal)));
      else
        await trx.insert(targetAnggaran).values({ kategoriId, bulan: awal, batasJumlah })
          .onConflictDoUpdate({ target: [targetAnggaran.kategoriId, targetAnggaran.bulan], set: { batasJumlah } });
    }
  });
}

export async function createStruk(v: { namaFile: string; tipeFile: string; ukuranByte: number; lokasiFile: string }): Promise<number> {
  const [{ id }] = await db.insert(struk).values(v).returning({ id: struk.id });
  return id;
}

export async function setHasilStruk(id: number, hasil: HasilBaca): Promise<void> {
  await db.update(struk).set({ status: "siap_diperiksa", hasilBaca: hasil }).where(eq(struk.id, id));
}

export async function deleteStruk(id: number): Promise<{ lokasiFile: string } | null> {
  const [berkas] = await db.delete(struk).where(and(eq(struk.id, id), ne(struk.status, "disimpan")))
    .returning({ lokasiFile: struk.lokasiFile });
  return berkas ?? null;
}

export async function hapusStrukBelumDisimpan(lebihTuaDari: Date): Promise<string[]> {
  const rows = await db.delete(struk).where(and(ne(struk.status, "disimpan"), lt(struk.diunggahPada, lebihTuaDari)))
    .returning({ lokasiFile: struk.lokasiFile });
  return rows.map((r) => r.lokasiFile);
}
