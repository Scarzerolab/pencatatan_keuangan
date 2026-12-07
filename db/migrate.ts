import { migrate } from "drizzle-orm/postgres-js/migrator";
import { db } from "./index";
import { kategori } from "./schema";

const bawaan = {
  pengeluaran: ["Makanan", "Transportasi", "Belanja", "Tagihan", "Hiburan", "Kesehatan", "Perjalanan", "Lainnya"],
  pemasukan: ["Gaji", "Lainnya"],
} as const;

export async function migrateAndSeed(): Promise<void> {
  await migrate(db, { migrationsFolder: "drizzle" });
  const baris = (["pengeluaran", "pemasukan"] as const).flatMap((jenis) =>
    bawaan[jenis].map((nama) => ({ nama, jenis })));
  await db.insert(kategori).values(baris).onConflictDoNothing();
}

if (import.meta.main) {
  await migrateAndSeed();
  await db.$client.end();
}
