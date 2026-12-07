"use client";

import { File as IkonBerkas, Upload } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type DragEvent } from "react";
import { batalkanStruk } from "@/app/actions";
import { FormTransaksi, KepalaDialog, TransactionDialog } from "@/components/transaction-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { bacaNdjson, teksBanner, ukuranBerkas, validasiUnggahan, type Tipe } from "@/lib/receipt/unggah";
import type { HasilBaca, Kategori } from "@/lib/types";

const ID_BERKAS = "berkas-struk";
const TIDAK_TERBACA = "Struk tidak terbaca. Coba foto yang lebih jelas atau catat manual.";

type Pesan =
  | { type: "progress"; persen: number; langkah: string }
  | { type: "hasil"; strukId: number; hasil: HasilBaca }
  | { type: "gagal" };

type Proses =
  | { tahap: "baca"; berkas: File; persen: number; langkah: string }
  | { tahap: "gagal"; berkas: File; pesan: string }
  | { tahap: "periksa"; url: string; tipe: Tipe; strukId: number; hasil: HasilBaca };

const tetapTerbuka = (event: Event) => event.preventDefault();

export function UnggahStruk() {
  return <Button id="unggah-struk" onClick={() => document.getElementById(ID_BERKAS)?.click()}>Unggah Struk</Button>;
}

export function ReceiptUpload({ kategori, hariIni }: { kategori: Kategori[]; hariIni: string }) {
  const [proses, setProses] = useState<Proses | null>(null);
  const [pesanZona, setPesanZona] = useState<string>();
  const [diseret, setDiseret] = useState(false);
  const [manual, setManual] = useState(false);
  const pembatal = useRef<AbortController>(null);

  async function unggah(berkas: File) {
    const cek = validasiUnggahan(berkas);
    setPesanZona("pesan" in cek ? cek.pesan : undefined);
    if ("pesan" in cek) return;

    const { signal } = (pembatal.current = new AbortController());
    const gagal = (pesan: string) => setProses({ tahap: "gagal", berkas, pesan });
    setProses({ tahap: "baca", berkas, persen: 0, langkah: "Mengunggah struk…" });

    try {
      const form = new FormData();
      form.set("file", berkas);
      const res = await fetch("/api/struk", { method: "POST", body: form, signal });
      if (!res.ok || !res.body) return gagal((await res.json().catch(() => null))?.pesan ?? TIDAK_TERBACA);

      let selesai = false;
      await bacaNdjson(res.body, (mentah) => {
        const pesan = mentah as Pesan;
        if (signal.aborted) {
          if (pesan.type === "hasil") void batalkanStruk(pesan.strukId);
          return;
        }
        if (pesan.type === "progress") return setProses({ tahap: "baca", berkas, persen: pesan.persen, langkah: pesan.langkah });
        selesai = true;
        if (pesan.type === "gagal") return gagal(TIDAK_TERBACA);
        setProses({ tahap: "periksa", url: URL.createObjectURL(berkas), tipe: cek.tipe, strukId: pesan.strukId, hasil: pesan.hasil });
      });
      if (!selesai && !signal.aborted) gagal(TIDAK_TERBACA);
    } catch {
      if (!signal.aborted) gagal(TIDAK_TERBACA);
    }
  }

  function tutup() {
    pembatal.current?.abort();
    if (proses?.tahap === "periksa") URL.revokeObjectURL(proses.url);
    setProses(null);
  }

  function batal() {
    if (proses?.tahap === "periksa") void batalkanStruk(proses.strukId);
    tutup();
  }

  function jatuhkan(event: DragEvent) {
    event.preventDefault();
    setDiseret(false);
    const berkas = event.dataTransfer.files[0];
    if (berkas) void unggah(berkas);
  }

  const periksa = proses?.tahap === "periksa" ? proses : null;
  const membaca = proses && proses.tahap !== "periksa" ? proses : null;

  return (
    <>
      <div
        onDragOver={(e) => { e.preventDefault(); setDiseret(true); }}
        onDragLeave={() => setDiseret(false)}
        onDrop={jatuhkan}
        className={`mt-6 flex min-h-28 items-center gap-5 border border-dashed px-9 py-6 ${diseret ? "border-foreground bg-track" : "border-ring bg-secondary"}`}
      >
        <Upload className="size-8" strokeWidth={1.5} />
        <div className="flex-1">
          <p className="font-semibold">Seret foto atau PDF struk ke sini</p>
          <p className="mt-1 text-sm text-muted-foreground">
            JPG, PNG, atau PDF, maks. 10 MB. Isian dibaca otomatis, Anda periksa sebelum disimpan.
          </p>
          {pesanZona && <p role="alert" className="mt-1 text-sm text-destructive">{pesanZona}</p>}
        </div>
        <Button variant="outline" className="w-31 bg-transparent" onClick={() => document.getElementById(ID_BERKAS)?.click()}>Pilih File</Button>
        <input
          id={ID_BERKAS}
          type="file"
          accept=".jpg,.jpeg,.png,.pdf"
          className="hidden"
          onChange={(e) => {
            const berkas = e.target.files?.[0];
            e.target.value = "";
            if (berkas) void unggah(berkas);
          }}
        />
      </div>

      <Dialog open={!!membaca} onOpenChange={batal}>
        <DialogContent showCloseButton={false} onInteractOutside={tetapTerbuka} className="w-160 gap-0 p-0 sm:max-w-160">
          <KepalaDialog judul="Membaca Struk" keterangan="Isian akan terisi otomatis. Biasanya hanya beberapa detik." tanpaTutup />
          {membaca && (
            <div className="px-10 pb-6">
              <div className="flex h-14 items-center gap-3 bg-secondary px-4">
                <IkonBerkas className="size-7 shrink-0" strokeWidth={1.5} />
                <span className="flex-1 truncate">{membaca.berkas.name}</span>
                <span className="text-muted-foreground">{ukuranBerkas(membaca.berkas.size)}</span>
              </div>
              {membaca.tahap === "baca" ? (
                <>
                  <div role="progressbar" aria-label="Kemajuan baca struk" aria-valuenow={membaca.persen} aria-valuemin={0} aria-valuemax={100} className="mt-7 h-1 bg-track">
                    <div className="h-full bg-foreground transition-[width] duration-300" style={{ width: `${membaca.persen}%` }} />
                  </div>
                  <div className="mt-3 flex justify-between text-[13px]">
                    <span className="text-muted-foreground">{membaca.langkah}</span>
                    <span className="font-semibold">{membaca.persen}%</span>
                  </div>
                </>
              ) : (
                <p role="alert" className="mt-6 text-destructive">{membaca.pesan}</p>
              )}
              <div className="mt-5 flex justify-end gap-3">
                {membaca.tahap === "gagal" && <Button onClick={() => { tutup(); setManual(true); }}>Tambah Manual</Button>}
                <Button variant="outline" className="w-30" onClick={batal}>Batal</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!periksa} onOpenChange={batal}>
        <DialogContent showCloseButton={false} onInteractOutside={tetapTerbuka} className="max-h-dvh w-240 gap-0 overflow-y-auto p-0 sm:max-w-240">
          <KepalaDialog
            judul="Periksa Hasil Baca Struk"
            keterangan="Isian di bawah dibaca otomatis dari struk. Koreksi bila ada yang salah, lalu simpan."
            className="pb-6"
          />
          {periksa && (
            <div className="grid grid-cols-[340px_1fr] gap-10 px-10 pb-10">
              <div className="flex h-120 items-center justify-center bg-secondary p-6">
                {periksa.tipe === "pdf" ? (
                  <iframe src={periksa.url} title="Pratinjau struk" className="size-full" />
                ) : (
                  <div className="relative size-full">
                    <Image src={periksa.url} alt="Pratinjau struk" fill unoptimized className="object-contain" />
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-6">
                <p className="bg-secondary px-4 py-3 text-sm">{teksBanner(periksa.hasil)}</p>
                <FormTransaksi
                  struk
                  kategori={kategori}
                  hariIni={hariIni}
                  awal={{ ...periksa.hasil, strukId: periksa.strukId }}
                  peringatanJumlah={periksa.hasil.jumlahPerluDicek ? "Periksa kembali jumlah ini." : undefined}
                  onSelesai={tutup}
                />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <TransactionDialog open={manual} onOpenChange={setManual} mode="tambah" kategori={kategori} hariIni={hariIni} />
    </>
  );
}
