import { sql } from "drizzle-orm";
import { bigint, check, date, index, integer, jsonb, pgEnum, pgTable, serial, timestamp, unique, varchar } from "drizzle-orm/pg-core";

export const jenisEnum = pgEnum("jenis", ["pengeluaran", "pemasukan"]);
export const statusStrukEnum = pgEnum("status_struk", ["membaca", "siap_diperiksa", "gagal", "disimpan"]);

const waktu = (nama: string) => timestamp(nama, { withTimezone: true }).notNull().defaultNow();

export const kategori = pgTable("kategori", {
  id: serial("id").primaryKey(),
  nama: varchar("nama", { length: 50 }).notNull(),
  jenis: jenisEnum("jenis").notNull(),
}, (t) => [unique("kategori_nama_jenis_unik").on(t.nama, t.jenis)]);

export const struk = pgTable("struk", {
  id: serial("id").primaryKey(),
  namaFile: varchar("nama_file", { length: 255 }).notNull(),
  tipeFile: varchar("tipe_file", { length: 10 }).notNull(),
  ukuranByte: integer("ukuran_byte").notNull(),
  lokasiFile: varchar("lokasi_file", { length: 500 }).notNull(),
  status: statusStrukEnum("status").notNull().default("membaca"),
  hasilBaca: jsonb("hasil_baca"),
  diunggahPada: waktu("diunggah_pada"),
});

export const transaksi = pgTable("transaksi", {
  id: serial("id").primaryKey(),
  tanggal: date("tanggal", { mode: "string" }).notNull(),
  keterangan: varchar("keterangan", { length: 200 }).notNull(),
  jumlah: bigint("jumlah", { mode: "number" }).notNull(),
  kategoriId: integer("kategori_id").notNull().references(() => kategori.id, { onDelete: "restrict" }),
  strukId: integer("struk_id").unique().references(() => struk.id, { onDelete: "set null" }),
  dibuatPada: waktu("dibuat_pada"),
  diubahPada: waktu("diubah_pada").$onUpdate(() => new Date()),
}, (t) => [
  check("transaksi_jumlah_positif", sql`${t.jumlah} > 0`),
  index("transaksi_tanggal_idx").on(t.tanggal),
]);

export const targetAnggaran = pgTable("target_anggaran", {
  id: serial("id").primaryKey(),
  kategoriId: integer("kategori_id").notNull().references(() => kategori.id, { onDelete: "cascade" }),
  bulan: date("bulan", { mode: "string" }).notNull(),
  batasJumlah: bigint("batas_jumlah", { mode: "number" }).notNull(),
}, (t) => [
  unique("target_anggaran_kategori_bulan_unik").on(t.kategoriId, t.bulan),
  check("target_anggaran_batas_positif", sql`${t.batasJumlah} > 0`),
]);
