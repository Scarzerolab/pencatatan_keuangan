import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Kategori } from "../types";
import { cariJumlah, cariTanggal, cariToko, parseReceipt, tebakKategori } from "./parse";

const baca = (nama: string) => readFileSync(join(import.meta.dirname, "fixtures", `${nama}.txt`), "utf8");
const jenius = baca("jenius-gray-psm4");
const bri = baca("bri-gray-psm4");
const cafe = ["cafe-gray-psm4", "cafe-raw-psm6", "cafe-clahe-psm6", "cafe-gray-psm6"].map(baca);
const [cafeKosong, cafeRaw, cafeClahe, cafeGray] = cafe;

const hariIni = "2026-12-07";
const kategori: Kategori[] = [
  ...["Makanan", "Transportasi", "Belanja", "Tagihan", "Hiburan", "Kesehatan", "Perjalanan", "Lainnya"]
    .map((nama, i) => ({ id: i + 1, nama, jenis: "pengeluaran" as const })),
  { id: 9, nama: "Gaji", jenis: "pemasukan" }, { id: 10, nama: "Lainnya", jenis: "pemasukan" },
];
const ctx = { hariIni, kategori, riwayat: [] };
const id = (nama: string) => kategori.find((k) => k.nama === nama)!.id;

test("cariJumlah reads the labelled total", () => {
  expect(cariJumlah(jenius)).toBe(64000);
  expect(cariJumlah(bri)).toBe(448992);
  expect(cariJumlah(cafeRaw)).toBe(86000);
  expect(cariJumlah(cafeClahe)).toBe(86000);
  expect(cariJumlah(cafeGray)).toBe(88000);
  expect(cariJumlah(cafeKosong)).toBeNull();
});

test("cariJumlah ignores subtotal, tax and payment lines", () => {
  expect(cariJumlah("DPP Rp 78,182\nSubtotal 86,000")).toBeNull();
  expect(cariJumlah("Sub Total 86,000\nTunai 100.000\nKembali 14.000\nQRIS Rp 88,000")).toBeNull();
  expect(cariJumlah("Total\nTunai 100.000")).toBeNull();
});

test("cariJumlah handles label priority and number shapes", () => {
  expect(cariJumlah("Total 10.000\nGrand Total 12.000")).toBe(12000);
  expect(cariJumlah("TOTAL 28 ,000")).toBe(28000);
  expect(cariJumlah("Total Belanja Rp1.250.000,00")).toBe(1250000);
  expect(cariJumlah("Total 4 item 45500")).toBe(45500);
  expect(cariJumlah("Total 9876543210123456")).toBeNull();
});

test("cariTanggal", () => {
  expect(cariTanggal(jenius)).toBe("2026-12-07");
  expect(cariTanggal(bri)).toBe("2026-12-05");
  expect(cariTanggal("30/10/2026 19:42")).toBe("2026-10-30");
  expect(cariTanggal("Tgl 01-02-2026")).toBe("2026-02-01");
  expect(cariTanggal("17 Agu 2026")).toBe("2026-08-17");
  expect(cariTanggal("31/02/2026 lalu 1 Mei 2026")).toBe("2026-05-01");
  expect(cariTanggal("12 Marsekal 2026")).toBeNull();
  for (const teks of cafe) expect(cariTanggal(teks)).toBeNull();
});

test("cariToko takes the destination, never the sender", () => {
  expect(cariToko(jenius)).toBe("warung jawa banyumas, DNP");
  expect(cariToko(bri)).toBe("AGODA Indonesia");
  expect(cariToko("INDOMARET JL. RAYA\nTotal 5.000")).toBe("Indomaret");
  expect(cariToko("To\n\nFrom\nNAMA PENGGUNA")).toBeNull();
  for (const teks of cafe) expect(cariToko(teks)).toBeNull();
});

test("tebakKategori", () => {
  expect(tebakKategori("warung jawa banyumas, DNP", kategori, [])).toBe(id("Makanan"));
  expect(tebakKategori("AGODA Indonesia", kategori, [])).toBe(id("Perjalanan"));
  expect(tebakKategori("Indomaret", kategori, [{ keterangan: "indomaret", kategoriId: id("Makanan") }])).toBe(id("Makanan"));
  expect(tebakKategori("Toko Sinar", kategori, [])).toBeNull();
  expect(tebakKategori("Premier Axle", kategori, [])).toBeNull();
  expect(tebakKategori("Gaji Oktober", kategori, [{ keterangan: "gaji oktober", kategoriId: id("Gaji") }])).toBeNull();
});

test("parseReceipt votes the cafe total and flags it", () => {
  expect(parseReceipt(cafe, ctx)).toEqual({
    jumlah: 86000, jumlahPerluDicek: true, tanggal: hariIni, keterangan: "", kategoriId: null, jenis: "pengeluaran",
    terbaca: { tanggal: false, keterangan: false, jumlah: true },
  });
});

test("parseReceipt with agreeing passes", () => {
  expect(parseReceipt([jenius, jenius], ctx)).toEqual({
    jumlah: 64000, jumlahPerluDicek: false, tanggal: "2026-12-07", keterangan: "warung jawa banyumas, DNP",
    kategoriId: id("Makanan"), jenis: "pengeluaran", terbaca: { tanggal: true, keterangan: true, jumlah: true },
  });
});

test("parseReceipt with a single vote, a tie or nothing", () => {
  expect(parseReceipt(["Total 5.000"], ctx)).toMatchObject({ jumlah: 5000, jumlahPerluDicek: true });
  expect(parseReceipt(["Total 5.000", "Total 6.000"], ctx).jumlah).toBe(5000);
  expect(parseReceipt([""], ctx)).toMatchObject({ jumlah: null, jumlahPerluDicek: true, terbaca: { jumlah: false } });
});

test("parseReceipt ignores dates outside the last 60 days", () => {
  for (const teks of ["01 Jan 2020", "08/12/2026", "07/10/2026"])
    expect(parseReceipt([teks], ctx)).toMatchObject({ tanggal: hariIni, terbaca: { tanggal: false } });
  expect(parseReceipt(["08/10/2026"], ctx).tanggal).toBe("2026-10-08");
});
