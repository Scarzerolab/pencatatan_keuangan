// OCR spike: run every receipt in reference/receipts through a few sharp
// preprocessing variants x tesseract page-segmentation modes, and write the text
// to reference/receipts/out/ for comparison. Throwaway; parseReceipt replaces it.
import sharp from "sharp";
import { readdir, mkdir } from "node:fs/promises";

const dir = "reference/receipts";
const out = `${dir}/out`;

const variants: Record<string, (img: sharp.Sharp) => sharp.Sharp> = {
  raw: (img) => img,
  gray: (img) => img.rotate().resize({ width: 2000 }).grayscale().normalize(),
  clahe: (img) =>
    img.rotate().resize({ width: 2000 }).grayscale().clahe({ width: 64, height: 64 }),
  threshold: (img) =>
    img.rotate().resize({ width: 2000 }).grayscale().clahe({ width: 64, height: 64 }).threshold(150),
};

async function ocr(png: Buffer, psm: number): Promise<string> {
  const proc = Bun.spawn(["tesseract", "stdin", "stdout", "-l", "ind+eng", "--psm", String(psm)], {
    stdin: png,
    stderr: "ignore",
  });
  return new Response(proc.stdout).text();
}

await mkdir(out, { recursive: true });
const files = (await readdir(dir)).filter((f) => /\.(png|jpe?g)$/i.test(f));

for (const file of files) {
  const name = file.replace(/\.\w+$/, "");
  for (const [variant, fn] of Object.entries(variants)) {
    const png = await fn(sharp(`${dir}/${file}`)).png().toBuffer();
    await Bun.write(`${out}/${name}.${variant}.png`, png);
    for (const psm of [4, 6]) {
      const text = await ocr(png, psm);
      await Bun.write(`${out}/${name}.${variant}.psm${psm}.txt`, text);
      console.log(`${name} ${variant} psm${psm}: ${text.split("\n").filter(Boolean).length} lines`);
    }
  }
}
