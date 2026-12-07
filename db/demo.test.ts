import { expect, test } from "bun:test";
import { sql } from "drizzle-orm";
import { getTargetBulan, getTransaksiBulan } from "../lib/queries";
import { buildRingkasan } from "../lib/summary";
import { isiDemo } from "./demo";
import { db } from "./index";

test("demo data reproduces the Dashboard mockup and refuses to run twice", async () => {
  await db.execute(sql`truncate transaksi, target_anggaran, struk`);
  await isiDemo();
  const rows = await getTransaksiBulan("2026-10");
  expect(rows).toHaveLength(37);
  expect(rows.slice(0, 8).map((r) => [r.tanggal.slice(8), r.keterangan, r.jumlah])).toEqual([
    ["30", "Indomaret, belanja bulanan", 487500], ["28", "Penjualan sepeda bekas", 500000],
    ["27", "Gojek ke kantor", 46000], ["25", "Gaji Oktober", 12000000], ["24", "Apotek K-24", 132000],
    ["22", "Bioskop XXI", 100000], ["20", "Tagihan internet IndiHome", 395000], ["18", "Makan siang warteg", 28000],
  ]);
  const r = buildRingkasan(rows, await getTargetBulan("2026-10"));
  expect(r).toMatchObject({ pemasukan: 12_500_000, pengeluaran: 7_845_000, jumlahPemasukan: 2 });
  expect(r.perKategori.map((k) => [k.nama, k.realisasi, k.target])).toEqual([
    ["Makanan", 2_180_000, 2_500_000], ["Transportasi", 1_150_000, 1_000_000], ["Belanja", 1_320_000, 1_500_000],
    ["Tagihan", 1_895_000, 2_000_000], ["Hiburan", 650_000, 800_000], ["Kesehatan", 650_000, 700_000],
  ]);
  await expect(isiDemo()).rejects.toThrow("Oktober 2026");
  expect(await getTransaksiBulan("2026-10")).toHaveLength(37);
});
