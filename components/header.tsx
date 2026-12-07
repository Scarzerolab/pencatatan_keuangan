import { MonthPicker } from "@/components/month-picker";
import { TambahManual } from "@/components/transaction-dialog";
import { Button } from "@/components/ui/button";
import type { Kategori } from "@/lib/types";

export function Header({ bulan, hariIni, kategori }: { bulan: string; hariIni: string; kategori: Kategori[] }) {
  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex h-20 w-7xl items-center justify-between">
        <p className="text-xl font-bold">Pencatatan Keuangan</p>
        <div className="flex gap-3">
          <MonthPicker bulan={bulan} hariIni={hariIni} />
          <TambahManual kategori={kategori} hariIni={hariIni} />
          <Button id="unggah-struk">Unggah Struk</Button>
        </div>
      </div>
    </header>
  );
}
