import type { HasilBaca } from "../types";

export type Tipe = "jpg" | "png" | "pdf";

const JENIS_BERKAS: Record<string, [Tipe, string]> = {
  jpg: ["jpg", "image/jpeg"], jpeg: ["jpg", "image/jpeg"], png: ["png", "image/png"], pdf: ["pdf", "application/pdf"],
};
export const MAKS_BYTE = 10 * 1024 * 1024;
export const PESAN_FORMAT = "Format tidak didukung. Gunakan JPG, PNG, atau PDF.";
export const PESAN_UKURAN = "Ukuran berkas melebihi 10 MB.";

export function validasiUnggahan(f: { name: string; type: string; size: number }): { tipe: Tipe } | { pesan: string } {
  const [tipe, mime] = JENIS_BERKAS[/\.([a-z]+)$/i.exec(f.name)?.[1].toLowerCase() ?? ""] ?? [];
  if (!tipe || f.type !== mime) return { pesan: PESAN_FORMAT };
  if (f.size > MAKS_BYTE) return { pesan: PESAN_UKURAN };
  return { tipe };
}

export function teksBanner({ terbaca, kategoriId }: HasilBaca): string {
  const bidang = [terbaca.jumlah && "total", terbaca.tanggal && "tanggal", terbaca.keterangan && "nama toko"].filter(Boolean) as string[];
  if (!bidang.length) return "Struk sulit dibaca. Lengkapi isian secara manual.";
  const daftar = new Intl.ListFormat("id", { type: "conjunction" }).format(bidang);
  const kalimat = `${daftar[0].toUpperCase()}${daftar.slice(1)} terbaca.`;
  return kategoriId === null ? kalimat : `${kalimat} Kategori adalah tebakan.`;
}

export const ukuranBerkas = (byte: number): string =>
  byte >= 1024 * 1024
    ? `${(byte / 1024 / 1024).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB`
    : `${Math.max(1, Math.round(byte / 1024))} KB`;

export async function bacaNdjson(aliran: ReadableStream<Uint8Array>, terima: (pesan: unknown) => void): Promise<void> {
  const pembaca = aliran.getReader();
  const dekoder = new TextDecoder();
  let sisa = "";
  for (;;) {
    const { done, value } = await pembaca.read();
    sisa += done ? "\n" : dekoder.decode(value, { stream: true });
    const baris = sisa.split("\n");
    sisa = baris.pop()!;
    for (const isi of baris) if (isi.trim()) terima(JSON.parse(isi));
    if (done) return;
  }
}
