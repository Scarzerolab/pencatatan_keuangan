import { io } from "next/cache";
import { Suspense } from "react";
import { BudgetChart } from "@/components/budget-chart";
import { CashFlow } from "@/components/cash-flow";
import { CategoryTargets } from "@/components/category-targets";
import { Header } from "@/components/header";
import { ReceiptUpload } from "@/components/receipt-upload";
import { TransactionsTable } from "@/components/transactions-table";
import { hariIniWIB, labelBulan, parseBulan, parseTampil } from "@/lib/date";
import { getKategori, getTargetBulan, getTransaksiBulan } from "@/lib/queries";
import { buildRingkasan } from "@/lib/summary";

const satu = (nilai: string | string[] | undefined) => (typeof nilai === "string" ? nilai : undefined);

async function Dashboard({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const params = await searchParams;
  await io();
  const hariIni = hariIniWIB();
  const bulan = parseBulan(satu(params.bulan), hariIni);
  const tampil = parseTampil(satu(params.tampil));
  const [transaksi, target, kategori] = await Promise.all([getTransaksiBulan(bulan), getTargetBulan(bulan), getKategori()]);
  const ringkasan = buildRingkasan(transaksi, target);
  const label = labelBulan(bulan);

  return (
    <>
      <Header bulan={bulan} hariIni={hariIni} kategori={kategori} />
      <main className="mx-auto w-7xl pt-12 pb-16">
        <p className="text-xs tracking-widest text-muted-foreground uppercase">Ringkasan bulanan</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight">{label}</h1>
        <CashFlow ringkasan={ringkasan} />
        <div className="mt-6 grid min-h-112 grid-cols-[784fr_472fr] gap-6">
          <BudgetChart baris={ringkasan.perKategori} label={label} />
          <CategoryTargets baris={ringkasan.perKategori} kategori={kategori} bulan={bulan} />
        </div>
        <TransactionsTable transaksi={transaksi} bulan={bulan} tampil={tampil} kategori={kategori} hariIni={hariIni}>
          <ReceiptUpload kategori={kategori} hariIni={hariIni} />
        </TransactionsTable>
      </main>
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<p className="p-20 text-sm text-muted-foreground">Memuat…</p>}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}
