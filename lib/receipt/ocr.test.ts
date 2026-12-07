import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { bacaTeks, OCR_PASSES, validasiUnggahan } from "./ocr";
import { cariJumlah } from "./parse";

const gambar = join(import.meta.dirname, "../../reference/receipts/jenius-qr.png");
const fixture = readFileSync(join(import.meta.dirname, "fixtures/jenius-gray-psm4.txt"), "utf8");
const adaTesseract = spawnSync("tesseract", ["--version"]).status === 0;

const FORMAT = "Format tidak didukung. Gunakan JPG, PNG, atau PDF.";

test.each([
  ["a.JPG", "image/jpeg", "jpg"], ["a.jpeg", "image/jpeg", "jpg"], ["a.png", "image/png", "png"], ["a.pdf", "application/pdf", "pdf"],
])("accepts %s", (name, type, tipe) => {
  expect(validasiUnggahan({ name, type, size: 1 })).toEqual({ tipe: tipe as "jpg" });
});

test.each([
  ["a.gif", "image/gif"], ["a.txt", "image/jpeg"], ["a.jpg", "text/plain"], ["a.png", "image/jpeg"], ["jpg", "image/jpeg"],
])("rejects %s (%s)", (name, type) => {
  expect(validasiUnggahan({ name, type, size: 1 })).toEqual({ pesan: FORMAT });
});

test("rejects more than 10 MB", () => {
  const berkas = { name: "a.png", type: "image/png" };
  expect(validasiUnggahan({ ...berkas, size: 10 * 1024 * 1024 })).toEqual({ tipe: "png" });
  expect(validasiUnggahan({ ...berkas, size: 10 * 1024 * 1024 + 1 })).toEqual({ pesan: "Ukuran berkas melebihi 10 MB." });
});

test("runs the four passes in order", () => {
  expect(OCR_PASSES.map((p) => `${p.prep}${p.psm}`)).toEqual(["gray4", "raw6", "clahe6", "gray6"]);
});

test("an aborted read stops with an error", async () => {
  await expect(bacaTeks(gambar, "png", undefined, AbortSignal.abort())).rejects.toThrow();
});

test("a disguised file is rejected", async () => {
  const palsu = join(mkdtempSync(join(tmpdir(), "ocr-")), "palsu.jpg");
  writeFileSync(palsu, "bukan gambar");
  await expect(bacaTeks(palsu, "jpg")).rejects.toThrow();
  await expect(bacaTeks(palsu, "pdf")).rejects.toThrow();
});

test.skipIf(!adaTesseract || !existsSync(gambar))("reads a real receipt in four passes", async () => {
  const kemajuan: string[] = [];
  const teks = await bacaTeks(gambar, "png", (selesai, total) => kemajuan.push(`${selesai}/${total}`));
  expect(teks).toHaveLength(4);
  expect(kemajuan).toEqual(["0/4", "1/4", "2/4", "3/4"]);
  expect(cariJumlah(teks[0])).toBe(cariJumlah(fixture));
}, 60_000);

test.skipIf(!adaTesseract)("reads the first page of a PDF", async () => {
  const folder = mkdtempSync(join(tmpdir(), "ocr-"));
  const pdf = join(folder, "a.pdf");
  const png = await sharp({ text: { text: "Total 12.500", dpi: 200 } }).extend({ top: 40, bottom: 40, left: 40, right: 40, background: "black" }).negate().flatten({ background: "white" }).jpeg().toBuffer();
  const { width, height } = await sharp(png).metadata();
  const objek = [
    "<</Type/Catalog/Pages 2 0 R>>",
    "<</Type/Pages/Kids[3 0 R]/Count 1>>",
    `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${width} ${height}]/Resources<</XObject<</G 4 0 R>>>>/Contents 5 0 R>>`,
  ];
  const isi = `q ${width} 0 0 ${height} 0 0 cm /G Do Q`;
  writeFileSync(pdf, Buffer.concat([
    Buffer.from(`%PDF-1.4\n${objek.map((o, i) => `${i + 1} 0 obj${o}endobj\n`).join("")}4 0 obj<</Type/XObject/Subtype/Image/Width ${width}/Height ${height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${png.length}>>stream\n`),
    png,
    Buffer.from(`\nendstream endobj\n5 0 obj<</Length ${isi.length}>>stream\n${isi}\nendstream endobj\ntrailer<</Root 1 0 R>>\n%%EOF`),
  ]));
  expect((await bacaTeks(pdf, "pdf")).join(" ")).toContain("12.500");
}, 60_000);
