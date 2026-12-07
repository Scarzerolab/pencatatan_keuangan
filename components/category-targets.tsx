import { TargetsDialog } from "@/components/targets-dialog";
import { formatRupiah } from "@/lib/money";
import type { Ringkasan } from "@/lib/summary";
import type { Kategori } from "@/lib/types";

export function CategoryTargets({ baris, kategori, bulan }: { baris: Ringkasan["perKategori"]; kategori: Kategori[]; bulan: string }) {
  return (
    <section className="border px-8 pt-7 pb-4">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold">Pengeluaran per Kategori</h2>
          <p className="text-sm text-muted-foreground">Realisasi terhadap target pengeluaran</p>
        </div>
        <TargetsDialog baris={baris} kategori={kategori} bulan={bulan} />
      </div>
      {baris.length === 0 ? (
        <p className="mt-16 text-center text-sm text-muted-foreground">Belum ada pengeluaran bulan ini.</p>
      ) : (
        <ul className="mt-4">
          {baris.map(({ kategoriId, nama, realisasi, target, selisih }) => {
            const lebih = selisih !== null && selisih < 0;
            return (
              <li key={kategoriId} className="min-h-14">
                <div className="flex justify-between text-sm">
                  <span>{nama}</span>
                  <span>{formatRupiah(realisasi)}{target !== null && ` / ${target.toLocaleString("id-ID")}`}</span>
                </div>
                {target !== null && selisih !== null && (
                  <>
                    <div className="mt-1 h-1 bg-track">
                      <div className={`h-full ${lebih ? "bg-destructive" : "bg-foreground"}`} style={{ width: `${Math.min(100, (realisasi / target) * 100)}%` }} />
                    </div>
                    <p className={`mt-1 text-xs ${lebih ? "text-destructive" : "text-muted-foreground"}`}>
                      {lebih ? "Lebih" : "Sisa"} {formatRupiah(Math.abs(selisih))}
                    </p>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
