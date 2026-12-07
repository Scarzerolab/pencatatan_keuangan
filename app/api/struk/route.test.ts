import { afterAll, beforeEach, expect, spyOn, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import sharp from "sharp";
import { db } from "../../../db";
import { struk } from "../../../db/schema";
import { createStruk } from "../../../lib/queries";
import { cariJumlah } from "../../../lib/receipt/parse";
import { POST } from "./route";

const akar = join(import.meta.dirname, "../../..");
const gambar = join(akar, "reference/receipts/jenius-qr.png");
const adaTesseract = spawnSync("tesseract", ["--version"]).status === 0;

const log = spyOn(console, "error").mockImplementation(() => {});
afterAll(() => log.mockRestore());

let folder: string;
beforeEach(async () => {
  await db.execute(sql`truncate transaksi, target_anggaran, struk`);
  folder = mkdtempSync(join(tmpdir(), "unggah-"));
  process.env.UPLOAD_DIR = folder;
});

function permintaan(isi: BlobPart, nama: string, tipe: string, signal?: AbortSignal) {
  const form = new FormData();
  form.set("file", new File([isi], nama, { type: tipe }));
  return new Request("http://localhost/api/struk", { method: "POST", body: form, signal });
}
const baca = async (res: Response) => (await res.text()).trim().split("\n").map((b) => JSON.parse(b));
const sisa = async () => ({ baris: (await db.select().from(struk)).length, berkas: readdirSync(folder).length });
const kosong = () => sharp({ create: { width: 300, height: 300, channels: 3, background: "white" } }).png().toBuffer();

test("rejects a bad upload with 400 before saving anything", async () => {
  const res = await POST(permintaan("x", "a.gif", "image/gif"));
  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ pesan: "Format tidak didukung. Gunakan JPG, PNG, atau PDF." });
  const besar = await POST(permintaan(new Uint8Array(10 * 1024 * 1024 + 1), "a.png", "image/png"));
  expect([besar.status, await besar.json()]).toEqual([400, { pesan: "Ukuran berkas melebihi 10 MB." }]);
  expect((await POST(new Request("http://localhost/api/struk", { method: "POST", body: "x" }))).status).toBe(400);
  expect(await sisa()).toEqual({ baris: 0, berkas: 0 });
});

test.each([["rusak.jpg", "image/jpeg"], ["rusak.pdf", "application/pdf"]])("reports %s as unreadable and leaves nothing", async (nama, tipe) => {
  const res = await POST(permintaan("bukan berkas asli", nama, tipe));
  expect(res.headers.get("content-type")).toStartWith("application/x-ndjson");
  const hasil = await baca(res);
  expect(hasil[0]).toEqual({ type: "progress", persen: 10, langkah: "Mengunggah struk…" });
  expect(hasil.at(-1)).toEqual({ type: "gagal", pesan: "Struk tidak terbaca." });
  expect(await sisa()).toEqual({ baris: 0, berkas: 0 });
});

test("an image without text is unreadable and leaves nothing", async () => {
  const hasil = await baca(await POST(permintaan(await kosong(), "a.png", "image/png")));
  expect(hasil.at(-1)).toEqual({ type: "gagal", pesan: "Struk tidak terbaca." });
  expect(await sisa()).toEqual({ baris: 0, berkas: 0 });
}, 60_000);

test("an aborted upload leaves nothing behind", async () => {
  const batal = new AbortController();
  const res = await POST(permintaan(await kosong(), "a.png", "image/png", batal.signal));
  batal.abort();
  await res.body!.cancel();
  await Bun.sleep(500);
  expect(await sisa()).toEqual({ baris: 0, berkas: 0 });
});

test("purges unsaved receipts older than 24 hours", async () => {
  const lama = join(folder, "lama.jpg");
  writeFileSync(lama, "x");
  await createStruk({ namaFile: "lama.jpg", tipeFile: "jpg", ukuranByte: 1, lokasiFile: lama });
  await db.execute(sql`update struk set diunggah_pada = now() - interval '25 hours'`);
  await baca(await POST(permintaan("x", "a.jpg", "image/jpeg")));
  expect(existsSync(lama)).toBe(false);
  expect(await sisa()).toEqual({ baris: 0, berkas: 0 });
});

test.skipIf(!adaTesseract || !existsSync(gambar))("streams progress then the result", async () => {
  const hasil = await baca(await POST(permintaan(readFileSync(gambar), "struk.png", "image/png")));
  expect(hasil.slice(0, -1).map((h) => h.persen)).toEqual([10, 20, 35, 50, 65, 90]);
  const akhir = hasil.at(-1);
  expect(akhir.type).toBe("hasil");
  expect(akhir.hasil.jumlah).toBe(cariJumlah(readFileSync(join(akar, "lib/receipt/fixtures/jenius-gray-psm4.txt"), "utf8")));
  const [baris] = await db.select().from(struk);
  expect(baris).toMatchObject({ id: akhir.strukId, status: "siap_diperiksa", namaFile: "struk.png", tipeFile: "png" });
  expect(existsSync(baris.lokasiFile)).toBe(true);
}, 60_000);

async function dariAsal(origin: string) {
  const dasar = permintaan("bukan gambar", "a.jpg", "image/jpeg");
  const headers = new Headers(dasar.headers);
  headers.set("host", "localhost:3000");
  headers.set("origin", origin);
  return POST(new Request(dasar, { headers }));
}

test("accepts a same-origin upload", async () => {
  const res = await dariAsal("http://localhost:3000");
  expect(res.status).toBe(200);
  await res.text();
});

test.each([["http://jahat.example"], ["http://localhost:4000"], ["null"]])("refuses origin %s and creates nothing", async (origin) => {
  const res = await dariAsal(origin);
  expect(res.status).toBe(403);
  expect(await res.json()).toEqual({ pesan: "Permintaan ditolak." });
  expect(await sisa()).toEqual({ baris: 0, berkas: 0 });
});
