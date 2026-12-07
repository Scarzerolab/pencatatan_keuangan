import { MonthPicker } from "@/components/month-picker";
import { Button } from "@/components/ui/button";

export function Header({ bulan, hariIni }: { bulan: string; hariIni: string }) {
  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex h-20 w-7xl items-center justify-between">
        <p className="text-xl font-bold">Pencatatan Keuangan</p>
        <div className="flex gap-3">
          <MonthPicker bulan={bulan} hariIni={hariIni} />
          <Button id="tambah-manual" variant="outline">Tambah Manual</Button>
          <Button id="unggah-struk">Unggah Struk</Button>
        </div>
      </div>
    </header>
  );
}
