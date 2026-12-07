import { formatRupiah } from "@/lib/money";
import type { Ringkasan } from "@/lib/summary";

function Kartu({ judul, jumlah, keterangan, garis }: { judul: string; jumlah: number; keterangan: string; garis: string }) {
  return (
    <div className={`border border-t-[3px] px-7 pt-7 pb-5 ${garis}`}>
      <p className="text-xs tracking-widest text-muted-foreground uppercase">{judul}</p>
      <p className="mt-2 text-[28px] leading-9 font-bold">{formatRupiah(jumlah)}</p>
      <p className="mt-3 text-sm text-muted-foreground">{keterangan}</p>
    </div>
  );
}

export function CashFlow({ ringkasan }: { ringkasan: Ringkasan }) {
  const { saldo, pemasukan, pengeluaran, jumlahPemasukan, persenPengeluaran } = ringkasan;
  return (
    <section className="mt-10">
      <h2 className="text-xs tracking-widest text-muted-foreground uppercase">Arus kas</h2>
      <div className="mt-2 grid min-h-38 grid-cols-[624fr_304fr_304fr] gap-6">
        <div className="bg-foreground px-8 py-7 text-background">
          <p className="text-xs tracking-widest text-background/70 uppercase">Saldo bulan ini</p>
          <p className="mt-2 text-[40px] leading-12 font-bold">{formatRupiah(saldo)}</p>
          <p className="text-sm text-background/70">Pemasukan dikurangi pengeluaran</p>
        </div>
        <Kartu judul="Pemasukan" jumlah={pemasukan} keterangan={`${jumlahPemasukan} transaksi`} garis="border-t-positive" />
        <Kartu
          judul="Pengeluaran"
          jumlah={pengeluaran}
          keterangan={persenPengeluaran === null
            ? "Belum ada pemasukan"
            : `${persenPengeluaran.toFixed(1).replace(".", ",")}% dari pemasukan`}
          garis="border-t-destructive"
        />
      </div>
    </section>
  );
}
