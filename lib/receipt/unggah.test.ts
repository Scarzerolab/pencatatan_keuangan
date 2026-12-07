import { expect, test } from "bun:test";
import type { HasilBaca } from "../types";
import { bacaNdjson, teksBanner, ukuranBerkas } from "./unggah";

const hasil = (tanggal: boolean, keterangan: boolean, jumlah: boolean, kategoriId: number | null = 1): HasilBaca => ({
  tanggal: "2026-10-30", keterangan: "x", kategoriId, jenis: "pengeluaran", jumlah: 1, jumlahPerluDicek: false,
  terbaca: { tanggal, keterangan, jumlah },
});

test("banner lists the fields that were read", () => {
  expect(teksBanner(hasil(true, true, true))).toBe("Total, tanggal, dan nama toko terbaca. Kategori adalah tebakan.");
  expect(teksBanner(hasil(true, false, true, null))).toBe("Total dan tanggal terbaca.");
  expect(teksBanner(hasil(false, true, false))).toBe("Nama toko terbaca. Kategori adalah tebakan.");
  expect(teksBanner(hasil(false, false, false, null))).toBe("Struk sulit dibaca. Lengkapi isian secara manual.");
});

test("file size label", () => {
  expect(ukuranBerkas(1_258_291)).toBe("1,2 MB");
  expect(ukuranBerkas(10 * 1024 * 1024)).toBe("10 MB");
  expect(ukuranBerkas(358_400)).toBe("350 KB");
  expect(ukuranBerkas(12)).toBe("1 KB");
});

test("reads NDJSON messages split across chunks", async () => {
  const potongan = ['{"a":1}\n{"b":', '"…"}\n', '{"c":3}'].map((p) => new TextEncoder().encode(p));
  const utuh = new Uint8Array(potongan.flatMap((p) => [...p]));
  const aliran = new ReadableStream({
    start(c) {
      for (let i = 0; i < utuh.length; i += 3) c.enqueue(utuh.slice(i, i + 3));
      c.close();
    },
  });
  const pesan: unknown[] = [];
  await bacaNdjson(aliran, (p) => pesan.push(p));
  expect(pesan).toEqual([{ a: 1 }, { b: "…" }, { c: 3 }]);
});
