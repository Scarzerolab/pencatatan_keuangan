import Link from "next/link";
import type { ReactNode } from "react";
import { MenuBaris } from "@/components/transaction-dialog";
import { Button } from "@/components/ui/button";
import { formatTanggal, labelBulan } from "@/lib/date";
import { formatBertanda } from "@/lib/money";
import type { Kategori, Transaksi } from "@/lib/types";

const kolom = [["Tanggal", "w-35"], ["Keterangan", "w-105"], ["Kategori", "w-50"], ["Jenis", ""], ["Jumlah", "w-50 text-right"]];

export function TransactionsTable({ transaksi, bulan, tampil, kategori, hariIni, children }: {
  transaksi: Transaksi[]; bulan: string; tampil: number; kategori: Kategori[]; hariIni: string; children?: ReactNode;
}) {
  const baris = transaksi.slice(0, tampil);
  return (
    <section className="mt-12">
      <h2 className="text-2xl font-bold">Transaksi</h2>
      <p className="mt-1 text-sm text-muted-foreground">{labelBulan(bulan)}, terbaru di atas</p>
      {children}
      <table className="mt-12 w-full table-fixed text-sm">
        <thead>
          <tr className="border-b border-foreground">
            {kolom.map(([nama, lebar]) => (
              <th key={nama} className={`pb-3 text-left text-xs font-normal tracking-widest text-muted-foreground uppercase ${lebar}`}>{nama}</th>
            ))}
            <th className="w-15"><span className="sr-only">Aksi</span></th>
          </tr>
        </thead>
        <tbody>
          {baris.length === 0 && (
            <tr className="border-b">
              <td colSpan={6} className="h-28 text-center text-muted-foreground">Belum ada transaksi di bulan ini.</td>
            </tr>
          )}
          {baris.map((t) => {
            const masuk = t.jenis === "pemasukan";
            return (
              <tr key={t.id} className="h-14 border-b">
                <td className="text-muted-foreground">{formatTanggal(t.tanggal)}</td>
                <td className="truncate pr-4" title={t.keterangan}>{t.keterangan}</td>
                <td>{t.kategori}</td>
                <td>
                  <span className={`inline-block border px-2.5 py-1 text-xs ${masuk ? "border-positive text-positive" : "border-destructive text-destructive"}`}>
                    {masuk ? "Pemasukan" : "Pengeluaran"}
                  </span>
                </td>
                <td className={`text-right font-semibold ${masuk ? "text-positive" : ""}`}>{formatBertanda(t.jumlah, t.jenis)}</td>
                <td className="text-right">
                  <MenuBaris transaksi={t} kategori={kategori} hariIni={hariIni} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="mt-6 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Menampilkan {baris.length} dari {transaksi.length} transaksi</p>
        {baris.length < transaksi.length && (
          <Button variant="outline" asChild>
            <Link href={`/?bulan=${bulan}&tampil=${tampil + 8}`} scroll={false}>Muat Lebih Banyak</Link>
          </Button>
        )}
      </div>
    </section>
  );
}
