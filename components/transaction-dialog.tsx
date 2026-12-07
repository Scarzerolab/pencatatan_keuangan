"use client";

import { Ellipsis, X } from "lucide-react";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { hapusTransaksi, simpanTransaksi } from "@/app/actions";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatRupiah, parseRupiahInput } from "@/lib/money";
import type { ActionResult, Jenis, Kategori, Transaksi } from "@/lib/types";
import type { TransaksiInput } from "@/lib/validate";

type Errors = Extract<ActionResult, { ok: false }>["errors"];
type Awal = Partial<TransaksiInput> & { id?: number; jenis?: Jenis };

export const kotak = "h-11 border-ring px-3.5 text-sm";
const judulIsian = "text-xs font-normal tracking-widest uppercase";

export const rapikan = (teks: string) => {
  const n = teks.trim() && parseRupiahInput(teks);
  return n ? formatRupiah(n) : teks;
};

function Isian({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={id} className={judulIsian}>{label}</Label>
      {children}
      {error && <p id={`${id}-error`} className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

const tandai = (id: string, error?: string) => ({
  id,
  "aria-invalid": !!error,
  "aria-describedby": error ? `${id}-error` : undefined,
});

export function FormTransaksi({ kategori, awal, hariIni, onSelesai, struk, peringatanJumlah }: {
  kategori: Kategori[]; awal?: Awal; hariIni: string; onSelesai: () => void; struk?: boolean; peringatanJumlah?: string;
}) {
  const [jenis, setJenis] = useState<Jenis>(awal?.jenis ?? "pengeluaran");
  const [tanggal, setTanggal] = useState(awal?.tanggal ?? hariIni);
  const [jumlah, setJumlah] = useState(awal?.jumlah ? formatRupiah(awal.jumlah) : "");
  const [keterangan, setKeterangan] = useState(awal?.keterangan ?? "");
  const [kategoriId, setKategoriId] = useState(awal?.kategoriId ? String(awal.kategoriId) : "");
  const [errors, setErrors] = useState<Errors>({});
  const [menyimpan, mulai] = useTransition();

  function pilihJenis(pilihan: Jenis) {
    if (pilihan === jenis) return;
    setJenis(pilihan);
    setKategoriId("");
  }

  function simpan(event: FormEvent) {
    event.preventDefault();
    mulai(async () => {
      try {
        const hasil = await simpanTransaksi({
          id: awal?.id,
          strukId: awal?.strukId,
          tanggal,
          keterangan,
          jumlah: parseRupiahInput(jumlah),
          kategoriId: kategoriId ? Number(kategoriId) : null,
        });
        if (hasil.ok) onSelesai();
        else setErrors(hasil.errors);
      } catch {
        setErrors({ form: "Transaksi gagal disimpan. Coba lagi." });
      }
    });
  }

  const errorJumlah = errors.jumlah ?? peringatanJumlah;

  const isianJenis = (
    <div className="grid content-start gap-2">
      <span id="jenis" className={judulIsian}>Jenis</span>
      <div role="group" aria-labelledby="jenis" className="grid grid-cols-2 border border-foreground">
        {(["pengeluaran", "pemasukan"] as const).map((pilihan) => (
          <button
            key={pilihan}
            type="button"
            aria-pressed={jenis === pilihan}
            onClick={() => pilihJenis(pilihan)}
            className="h-[42px] text-sm capitalize aria-pressed:bg-foreground aria-pressed:font-semibold aria-pressed:text-background"
          >
            {pilihan}
          </button>
        ))}
      </div>
    </div>
  );
  const isianTanggalJumlah = (
    <div className="grid grid-cols-2 gap-5">
      <Isian id="tanggal" label="Tanggal" error={errors.tanggal}>
        <Input {...tandai("tanggal", errors.tanggal)} type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} className={kotak} />
      </Isian>
      <Isian id="jumlah" label="Jumlah" error={errorJumlah}>
        <Input
          {...tandai("jumlah", errorJumlah)}
          inputMode="numeric"
          autoComplete="off"
          placeholder="Rp 0"
          value={jumlah}
          onChange={(e) => setJumlah(e.target.value)}
          onBlur={() => setJumlah(rapikan(jumlah))}
          className={kotak}
        />
      </Isian>
    </div>
  );
  const isianKeterangan = (
    <Isian id="keterangan" label="Keterangan" error={errors.keterangan}>
      <Input
        {...tandai("keterangan", errors.keterangan)}
        autoComplete="off"
        placeholder="Contoh: makan siang, gaji, bensin"
        value={keterangan}
        onChange={(e) => setKeterangan(e.target.value)}
        className={kotak}
      />
    </Isian>
  );
  const isianKategori = (
    <Isian id="kategori" label="Kategori" error={errors.kategoriId}>
      <Select value={kategoriId} onValueChange={setKategoriId}>
        <SelectTrigger {...tandai("kategori", errors.kategoriId)} className={`${kotak} w-full data-[size=default]:h-11`}>
          <SelectValue placeholder="Pilih kategori" />
        </SelectTrigger>
        <SelectContent position="popper">
          {kategori.filter((k) => k.jenis === jenis).map((k) => (
            <SelectItem key={k.id} value={String(k.id)} className="py-2">{k.nama}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      {!struk && <p className="text-xs text-muted-foreground">Daftar kategori menyesuaikan jenis yang dipilih.</p>}
    </Isian>
  );

  return (
    <form onSubmit={simpan} noValidate className="flex flex-1 flex-col">
      <div className={struk ? "grid gap-6" : "grid gap-6 px-10 pb-10"}>
        {struk ? (
          <>
            {isianTanggalJumlah}
            {isianKeterangan}
            <div className="grid grid-cols-2 gap-5">{isianKategori}{isianJenis}</div>
          </>
        ) : (
          <>
            {isianJenis}
            {isianTanggalJumlah}
            {isianKeterangan}
            {isianKategori}
          </>
        )}
        {errors.form && <p role="alert" className="text-sm text-destructive">{errors.form}</p>}
      </div>
      <div className={struk ? "mt-auto flex justify-end gap-3 pt-6" : "flex justify-end gap-3 border-t px-10 py-8"}>
        <DialogClose asChild>
          <Button type="button" variant="outline" className="w-30">Batal</Button>
        </DialogClose>
        <Button type="submit" disabled={menyimpan} className="w-55">Simpan Transaksi</Button>
      </div>
    </form>
  );
}

export function KepalaDialog({ judul, keterangan, className = "pb-8", tanpaTutup }: {
  judul: string; keterangan: string; className?: string; tanpaTutup?: boolean;
}) {
  return (
    <div className={`px-10 pt-10 ${className}`}>
      <DialogTitle className="text-2xl leading-8 font-bold">{judul}</DialogTitle>
      <DialogDescription className="mt-1">{keterangan}</DialogDescription>
      {!tanpaTutup && (
        <DialogClose className="absolute top-9 right-9 p-1" aria-label="Tutup">
          <X className="size-6" />
        </DialogClose>
      )}
    </div>
  );
}

export function TransactionDialog({ open, onOpenChange, kategori, awal, mode, hariIni }: {
  open: boolean; onOpenChange(open: boolean): void; kategori: Kategori[]; awal?: Awal; mode: "tambah" | "ubah"; hariIni: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="max-h-dvh w-160 gap-0 overflow-y-auto p-0 sm:max-w-160">
        <KepalaDialog
          judul={mode === "tambah" ? "Tambah Transaksi" : "Ubah Transaksi"}
          keterangan={mode === "tambah" ? "Catat pemasukan atau pengeluaran tanpa struk." : "Perbarui data transaksi."}
        />
        <FormTransaksi kategori={kategori} awal={awal} hariIni={hariIni} onSelesai={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

export function TambahManual({ kategori, hariIni }: { kategori: Kategori[]; hariIni: string }) {
  const [buka, setBuka] = useState(false);
  return (
    <>
      <Button id="tambah-manual" variant="outline" onClick={() => setBuka(true)}>Tambah Manual</Button>
      <TransactionDialog open={buka} onOpenChange={setBuka} mode="tambah" kategori={kategori} hariIni={hariIni} />
    </>
  );
}

export function MenuBaris({ transaksi, kategori, hariIni }: { transaksi: Transaksi; kategori: Kategori[]; hariIni: string }) {
  const [aksi, setAksi] = useState<"ubah" | "hapus" | null>(null);
  const [error, setError] = useState<string>();
  const [menghapus, mulai] = useTransition();

  function hapus() {
    mulai(async () => {
      try {
        const hasil = await hapusTransaksi(transaksi.id);
        if (hasil.ok) setAksi(null);
        else setError(hasil.errors.form);
      } catch {
        setError("Transaksi gagal dihapus. Coba lagi.");
      }
    });
  }

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={`Aksi untuk ${transaksi.keterangan}`}>
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-32">
          <DropdownMenuItem onSelect={() => setAksi("ubah")}>Ubah</DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={() => { setError(undefined); setAksi("hapus"); }}>Hapus</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <TransactionDialog open={aksi === "ubah"} onOpenChange={() => setAksi(null)} mode="ubah" awal={transaksi} kategori={kategori} hariIni={hariIni} />
      <AlertDialog open={aksi === "hapus"} onOpenChange={() => setAksi(null)}>
        <AlertDialogContent className="gap-0 p-8 text-left data-[size=default]:sm:max-w-md">
          <AlertDialogTitle className="text-xl font-bold">Hapus transaksi?</AlertDialogTitle>
          <AlertDialogDescription className="mt-2 break-words">“{transaksi.keterangan}” akan dihapus permanen.</AlertDialogDescription>
          {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
          <div className="mt-8 flex justify-end gap-3">
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <Button className="bg-destructive text-white hover:bg-destructive/90" disabled={menghapus} onClick={hapus}>Hapus</Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
