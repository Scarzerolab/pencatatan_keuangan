import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp, { type Sharp } from "sharp";
import type { Tipe } from "./unggah";

export { MAKS_BYTE, PESAN_FORMAT, PESAN_UKURAN, validasiUnggahan } from "./unggah";

export const OCR_PASSES = [
  { prep: "gray", psm: 4 }, { prep: "raw", psm: 6 }, { prep: "clahe", psm: 6 }, { prep: "gray", psm: 6 },
] as const;

const besarAbu = (img: Sharp) => img.rotate().resize({ width: 2000 }).grayscale();
const PREP = {
  raw: (img: Sharp) => img,
  gray: (img: Sharp) => besarAbu(img).normalize(),
  clahe: (img: Sharp) => besarAbu(img).clahe({ width: 64, height: 64 }),
};

function jalankan(perintah: string, argumen: string[], signal?: AbortSignal, masukan?: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const proses = spawn(perintah, argumen, { signal, timeout: 60_000 });
    const keluaran: Buffer[] = [];
    proses.stdout.on("data", (potongan: Buffer) => keluaran.push(potongan));
    proses.stderr.resume();
    proses.stdin.on("error", () => {});
    proses.on("error", reject);
    proses.on("close", (kode) =>
      kode === 0 ? resolve(Buffer.concat(keluaran).toString()) : reject(new Error(`${perintah} gagal (${kode})`)));
    proses.stdin.end(masukan);
  });
}

export async function bacaTeks(
  lokasi: string,
  tipe: Tipe,
  onPass?: (selesai: number, total: number) => void,
  signal?: AbortSignal,
): Promise<string[]> {
  const sementara = tipe === "pdf" ? await mkdtemp(join(tmpdir(), "struk-")) : null;
  try {
    let gambar = lokasi;
    if (sementara) {
      const dasar = join(sementara, "halaman");
      await jalankan("pdftoppm", ["-png", "-r", "200", "-f", "1", "-l", "1", "-singlefile", lokasi, dasar], signal);
      gambar = `${dasar}.png`;
    }
    const teks: string[] = [];
    for (const [i, { prep, psm }] of OCR_PASSES.entries()) {
      signal?.throwIfAborted();
      onPass?.(i, OCR_PASSES.length);
      const png = await PREP[prep](sharp(gambar)).png().toBuffer();
      teks.push(await jalankan("tesseract", ["stdin", "stdout", "-l", "ind+eng", "--psm", String(psm)], signal, png));
    }
    return teks;
  } finally {
    if (sementara) await rm(sementara, { recursive: true, force: true });
  }
}
