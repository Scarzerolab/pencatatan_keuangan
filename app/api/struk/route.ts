import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { hariIniWIB } from "../../../lib/date";
import {
  createStruk, deleteStruk, getKategori, getRiwayatKategori, hapusStrukBelumDisimpan, setHasilStruk,
} from "../../../lib/queries";
import { bacaTeks, MAKS_BYTE, PESAN_FORMAT, PESAN_UKURAN, validasiUnggahan } from "../../../lib/receipt/ocr";
import { parseReceipt } from "../../../lib/receipt/parse";

const tolak = (pesan: string) => Response.json({ pesan }, { status: 400 });
const hapusBerkas = (lokasi: string) => rm(lokasi, { force: true }).catch(console.error);

const asalAsing = (request: Request) => {
  const asal = request.headers.get("origin");
  return asal !== null && URL.parse(asal)?.host !== request.headers.get("host");
};

export async function POST(request: Request) {
  if (asalAsing(request)) return Response.json({ pesan: "Permintaan ditolak." }, { status: 403 });
  if (Number(request.headers.get("content-length")) > MAKS_BYTE + 64 * 1024) return tolak(PESAN_UKURAN);
  const berkas = (await request.formData().catch(() => null))?.get("file");
  if (!(berkas instanceof File)) return tolak(PESAN_FORMAT);
  const cek = validasiUnggahan(berkas);
  if ("pesan" in cek) return tolak(cek.pesan);
  const { tipe } = cek;

  await Promise.all((await hapusStrukBelumDisimpan(new Date(Date.now() - 86_400_000))).map(hapusBerkas));

  const folder = process.env.UPLOAD_DIR ?? "./uploads";
  const lokasi = join(folder, `${randomUUID()}.${tipe}`);
  await mkdir(folder, { recursive: true });
  await writeFile(lokasi, Buffer.from(await berkas.arrayBuffer()));
  const strukId = await createStruk({
    namaFile: berkas.name.slice(0, 255), tipeFile: tipe, ukuranByte: berkas.size, lokasiFile: lokasi,
  }).catch(async (galat) => {
    await hapusBerkas(lokasi);
    throw galat;
  });

  const ditutup = new AbortController();
  const signal = AbortSignal.any([request.signal, ditutup.signal]);
  const buang = async () => {
    await deleteStruk(strukId).catch(console.error);
    await hapusBerkas(lokasi);
  };

  const aliran = new ReadableStream({
    start(controller) {
      const kirim = (data: object) => {
        if (!signal.aborted) controller.enqueue(new TextEncoder().encode(`${JSON.stringify(data)}\n`));
      };
      const maju = (persen: number, langkah: string) => kirim({ type: "progress", persen, langkah });

      async function proses() {
        try {
          maju(10, "Mengunggah struk…");
          const teks = await bacaTeks(lokasi, tipe, (selesai) => maju(20 + 15 * selesai, "Membaca teks struk…"), signal);
          if (teks.every((t) => !t.trim())) throw new Error("Tidak ada teks di struk");
          maju(90, "Membaca total dan tanggal…");
          const hasil = parseReceipt(teks, {
            hariIni: hariIniWIB(), kategori: await getKategori(), riwayat: await getRiwayatKategori(),
          });
          await setHasilStruk(strukId, hasil);
          signal.throwIfAborted();
          kirim({ type: "hasil", strukId, hasil });
        } catch (galat) {
          await buang();
          if (!signal.aborted) console.error(galat);
          kirim({ type: "gagal", pesan: "Struk tidak terbaca." });
        }
        if (!signal.aborted) controller.close();
      }
      void proses();
    },
    cancel() {
      ditutup.abort();
    },
  });

  return new Response(aliran, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
}
