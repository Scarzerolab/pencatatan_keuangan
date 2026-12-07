import { expect, test } from "bun:test";
import { asc } from "drizzle-orm";
import { db } from "./index";
import { migrateAndSeed } from "./migrate";
import { kategori, targetAnggaran, transaksi } from "./schema";

test("seeds default categories once", async () => {
  await migrateAndSeed();
  const rows = await db.select().from(kategori).orderBy(asc(kategori.id));
  expect(rows.filter((r) => r.jenis === "pengeluaran").map((r) => r.nama)).toEqual(
    ["Makanan", "Transportasi", "Belanja", "Tagihan", "Hiburan", "Kesehatan", "Perjalanan", "Lainnya"]);
  expect(rows.filter((r) => r.jenis === "pemasukan").map((r) => r.nama)).toEqual(["Gaji", "Lainnya"]);
});

test("rejects non-positive jumlah", async () => {
  const [k] = await db.select().from(kategori).limit(1);
  const insert = db.insert(transaksi).values({ tanggal: "2026-10-01", keterangan: "x", jumlah: 0, kategoriId: k.id });
  await expect(insert.execute()).rejects.toMatchObject({ cause: { constraint_name: "transaksi_jumlah_positif" } });
});

test("rejects a second target for the same category and month", async () => {
  const [k] = await db.select().from(kategori).limit(1);
  await db.delete(targetAnggaran);
  const target = { kategoriId: k.id, bulan: "2026-10-01", batasJumlah: 1000 };
  await db.insert(targetAnggaran).values(target);
  await expect(db.insert(targetAnggaran).values(target).execute()).rejects.toMatchObject({
    cause: { constraint_name: "target_anggaran_kategori_bulan_unik" },
  });
});
