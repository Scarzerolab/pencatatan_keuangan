"use client";

import { useState, useTransition, type FormEvent } from "react";
import { simpanTarget } from "@/app/actions";
import { KepalaDialog, kotak, rapikan } from "@/components/transaction-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { labelBulan } from "@/lib/date";
import { formatRupiah, parseRupiahInput } from "@/lib/money";
import type { Ringkasan } from "@/lib/summary";
import type { Kategori } from "@/lib/types";

type Props = { baris: Ringkasan["perKategori"]; kategori: Kategori[]; bulan: string };

function FormTarget({ baris, kategori, bulan, onSelesai }: Props & { onSelesai: () => void }) {
  const pengeluaran = kategori.filter((k) => k.jenis === "pengeluaran");
  const [isian, setIsian] = useState<Record<number, string>>(() =>
    Object.fromEntries(baris.flatMap((b) => (b.target === null ? [] : [[b.kategoriId, formatRupiah(b.target)]]))));
  const [error, setError] = useState<string>();
  const [menyimpan, mulai] = useTransition();
  const ubah = (id: number, teks: string) => setIsian((lama) => ({ ...lama, [id]: teks }));

  function simpan(event: FormEvent) {
    event.preventDefault();
    mulai(async () => {
      try {
        const hasil = await simpanTarget(bulan, pengeluaran.map(({ id }) => {
          const teks = isian[id]?.trim();
          return { kategoriId: id, batasJumlah: teks ? (parseRupiahInput(teks) ?? 0) : null };
        }));
        if (hasil.ok) onSelesai();
        else setError(hasil.errors.form);
      } catch {
        setError("Target gagal disimpan. Coba lagi.");
      }
    });
  }

  return (
    <form onSubmit={simpan} noValidate>
      <div className="grid gap-3 px-10 pb-10">
        {pengeluaran.map(({ id, nama }) => (
          <div key={id} className="grid grid-cols-2 items-center gap-5">
            <Label htmlFor={`target-${id}`} className="font-normal">{nama}</Label>
            <Input
              id={`target-${id}`}
              inputMode="numeric"
              autoComplete="off"
              placeholder="Rp 0"
              value={isian[id] ?? ""}
              onChange={(e) => ubah(id, e.target.value)}
              onBlur={(e) => ubah(id, rapikan(e.target.value))}
              className={`${kotak} text-right`}
            />
          </div>
        ))}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
      <div className="flex justify-end gap-3 border-t px-10 py-8">
        <DialogClose asChild>
          <Button type="button" variant="outline" className="w-30">Batal</Button>
        </DialogClose>
        <Button type="submit" disabled={menyimpan} className="w-55">Simpan Target</Button>
      </div>
    </form>
  );
}

export function TargetsDialog(props: Props) {
  const [buka, setBuka] = useState(false);
  return (
    <Dialog open={buka} onOpenChange={setBuka}>
      <DialogTrigger className="text-sm font-semibold underline underline-offset-4">Atur Target</DialogTrigger>
      <DialogContent showCloseButton={false} className="max-h-dvh w-160 gap-0 overflow-y-auto p-0 sm:max-w-160">
        <KepalaDialog judul="Atur Target" keterangan={`Batas pengeluaran per kategori untuk ${labelBulan(props.bulan)}.`} />
        <FormTarget {...props} onSelesai={() => setBuka(false)} />
      </DialogContent>
    </Dialog>
  );
}
