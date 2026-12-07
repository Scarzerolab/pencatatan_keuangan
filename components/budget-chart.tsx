import { formatRupiah, formatSingkat } from "@/lib/money";
import { skalaSumbu, type Ringkasan } from "@/lib/summary";

const KIRI = 40;
const LEBAR = 720;
const DASAR = 284;
const TINGGI = 260;
const BATANG = 28;

const legenda = [["Anggaran", "bg-taupe"], ["Pengeluaran", "bg-foreground"], ["Melebihi anggaran", "bg-destructive"]];

export function BudgetChart({ baris, label }: { baris: Ringkasan["perKategori"]; label: string }) {
  const { ticks, atas } = skalaSumbu(Math.max(0, ...baris.flatMap((b) => [b.realisasi, b.target ?? 0])));
  const kelompok = (LEBAR - KIRI) / baris.length;
  const tinggi = (n: number) => (n / atas) * TINGGI;

  return (
    <section className="border px-8 pt-7 pb-4">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold">Anggaran vs Pengeluaran</h2>
          <p className="text-sm text-muted-foreground">Per kategori, {label}</p>
        </div>
        <ul className="flex gap-6 text-xs text-muted-foreground">
          {legenda.map(([nama, warna]) => (
            <li key={nama} className="flex items-center gap-1.5">
              <span className={`size-2.5 ${warna}`} />
              {nama}
            </li>
          ))}
        </ul>
      </div>
      {baris.length === 0 ? (
        <p className="flex h-78 items-center justify-center text-sm text-muted-foreground">Belum ada pengeluaran bulan ini.</p>
      ) : (
        <svg viewBox={`0 0 ${LEBAR} 312`} className="mt-7 w-full overflow-visible text-xs" role="img" aria-label={`Anggaran dan pengeluaran per kategori, ${label}`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={KIRI} x2={LEBAR} y1={DASAR - tinggi(t)} y2={DASAR - tinggi(t)} className={t === 0 ? "stroke-foreground" : "stroke-border"} />
              <text x={KIRI - 8} y={DASAR - tinggi(t) + 4} textAnchor="end" className="fill-muted-foreground">{formatSingkat(t)}</text>
            </g>
          ))}
          {baris.map((b, i) => {
            const tengah = KIRI + kelompok * (i + 0.5);
            return (
              <g key={b.kategoriId}>
                {b.target !== null && (
                  <rect x={tengah - BATANG - 2} y={DASAR - tinggi(b.target)} width={BATANG} height={tinggi(b.target)} className="fill-taupe">
                    <title>{`Anggaran ${b.nama}: ${formatRupiah(b.target)}`}</title>
                  </rect>
                )}
                <rect x={tengah + 2} y={DASAR - tinggi(b.realisasi)} width={BATANG} height={tinggi(b.realisasi)} className={b.selisih !== null && b.selisih < 0 ? "fill-destructive" : "fill-foreground"}>
                  <title>{`Pengeluaran ${b.nama}: ${formatRupiah(b.realisasi)}`}</title>
                </rect>
                <text x={tengah} y={DASAR + 24} textAnchor="middle" className="fill-muted-foreground">{b.nama}</text>
              </g>
            );
          })}
        </svg>
      )}
    </section>
  );
}
