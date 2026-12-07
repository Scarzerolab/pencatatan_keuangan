import { MonthPicker } from "@/components/month-picker";
import { UnggahStruk } from "@/components/receipt-upload";
import { TambahManual } from "@/components/transaction-dialog";
import type { Kategori } from "@/lib/types";

export function Header({ bulan, hariIni, kategori }: { bulan: string; hariIni: string; kategori: Kategori[] }) {
  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex h-20 w-7xl items-center justify-between">
        <p className="text-xl font-bold">Pencatatan Keuangan</p>
        <div className="flex gap-3">
          <MonthPicker bulan={bulan} hariIni={hariIni} />
          <TambahManual kategori={kategori} hariIni={hariIni} />
          <UnggahStruk />
        </div>
      </div>
    </header>
  );
}
