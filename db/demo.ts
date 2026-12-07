import { createTransaksi, getKategori, getTransaksiBulan, simpanTargetBulan } from "../lib/queries";
import type { Jenis } from "../lib/types";
import { db } from "./index";

const tampil: [number, string, number, string, Jenis?][] = [
  [18, "Makan siang warteg", 28_000, "Makanan"],
  [20, "Tagihan internet IndiHome", 395_000, "Tagihan"],
  [22, "Bioskop XXI", 100_000, "Hiburan"],
  [24, "Apotek K-24", 132_000, "Kesehatan"],
  [25, "Gaji Oktober", 12_000_000, "Gaji", "pemasukan"],
  [27, "Gojek ke kantor", 46_000, "Transportasi"],
  [28, "Penjualan sepeda bekas", 500_000, "Lainnya", "pemasukan"],
  [30, "Indomaret, belanja bulanan", 487_500, "Belanja"],
];

const lainnya: [string, string, number, number][] = [
  ["Makanan", "Makan di warung", 2_152_000, 12],
  ["Transportasi", "Ongkos perjalanan", 1_104_000, 8],
  ["Belanja", "Belanja harian", 832_500, 3],
  ["Tagihan", "Tagihan bulanan", 1_500_000, 2],
  ["Hiburan", "Hiburan akhir pekan", 550_000, 2],
  ["Kesehatan", "Obat dan vitamin", 518_000, 2],
];

const target: [string, number][] = [
  ["Makanan", 2_500_000], ["Transportasi", 1_000_000], ["Belanja", 1_500_000],
  ["Tagihan", 2_000_000], ["Hiburan", 800_000], ["Kesehatan", 700_000],
];

export async function isiDemo(): Promise<void> {
  if ((await getTransaksiBulan("2026-10")).length)
    throw new Error("Oktober 2026 sudah berisi transaksi; data demo tidak ditambahkan.");

  const kategori = await getKategori();
  const idKategori = (nama: string, jenis: Jenis = "pengeluaran") =>
    kategori.find((k) => k.nama === nama && k.jenis === jenis)!.id;
  const tambah = (hari: number, keterangan: string, jumlah: number, kategoriId: number) =>
    createTransaksi({ tanggal: `2026-10-${String(hari).padStart(2, "0")}`, keterangan, jumlah, kategoriId });

  let urutan = 0;
  for (const [nama, keterangan, total, n] of lainnya) {
    const bagian = Math.floor(total / n / 500) * 500;
    for (let i = 0; i < n; i++)
      await tambah(1 + (urutan++ % 17), keterangan, i === n - 1 ? total - bagian * (n - 1) : bagian, idKategori(nama));
  }
  for (const [hari, keterangan, jumlah, nama, jenis] of tampil)
    await tambah(hari, keterangan, jumlah, idKategori(nama, jenis));

  await simpanTargetBulan("2026-10",
    target.map(([nama, batasJumlah]) => ({ kategoriId: idKategori(nama), batasJumlah })));
}

if (import.meta.main) {
  await isiDemo();
  await db.$client.end();
}
