CREATE TYPE "public"."jenis" AS ENUM('pengeluaran', 'pemasukan');--> statement-breakpoint
CREATE TYPE "public"."status_struk" AS ENUM('membaca', 'siap_diperiksa', 'gagal', 'disimpan');--> statement-breakpoint
CREATE TABLE "kategori" (
	"id" serial PRIMARY KEY NOT NULL,
	"nama" varchar(50) NOT NULL,
	"jenis" "jenis" NOT NULL,
	CONSTRAINT "kategori_nama_jenis_unik" UNIQUE("nama","jenis")
);
--> statement-breakpoint
CREATE TABLE "struk" (
	"id" serial PRIMARY KEY NOT NULL,
	"nama_file" varchar(255) NOT NULL,
	"tipe_file" varchar(10) NOT NULL,
	"ukuran_byte" integer NOT NULL,
	"lokasi_file" varchar(500) NOT NULL,
	"status" "status_struk" DEFAULT 'membaca' NOT NULL,
	"hasil_baca" jsonb,
	"diunggah_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "target_anggaran" (
	"id" serial PRIMARY KEY NOT NULL,
	"kategori_id" integer NOT NULL,
	"bulan" date NOT NULL,
	"batas_jumlah" bigint NOT NULL,
	CONSTRAINT "target_anggaran_kategori_bulan_unik" UNIQUE("kategori_id","bulan"),
	CONSTRAINT "target_anggaran_batas_positif" CHECK ("target_anggaran"."batas_jumlah" > 0)
);
--> statement-breakpoint
CREATE TABLE "transaksi" (
	"id" serial PRIMARY KEY NOT NULL,
	"tanggal" date NOT NULL,
	"keterangan" varchar(200) NOT NULL,
	"jumlah" bigint NOT NULL,
	"kategori_id" integer NOT NULL,
	"struk_id" integer,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "transaksi_struk_id_unique" UNIQUE("struk_id"),
	CONSTRAINT "transaksi_jumlah_positif" CHECK ("transaksi"."jumlah" > 0)
);
--> statement-breakpoint
ALTER TABLE "target_anggaran" ADD CONSTRAINT "target_anggaran_kategori_id_kategori_id_fk" FOREIGN KEY ("kategori_id") REFERENCES "public"."kategori"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaksi" ADD CONSTRAINT "transaksi_kategori_id_kategori_id_fk" FOREIGN KEY ("kategori_id") REFERENCES "public"."kategori"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaksi" ADD CONSTRAINT "transaksi_struk_id_struk_id_fk" FOREIGN KEY ("struk_id") REFERENCES "public"."struk"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "transaksi_tanggal_idx" ON "transaksi" USING btree ("tanggal");