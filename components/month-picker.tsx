import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { daftarBulan, labelBulan } from "@/lib/date";

export function MonthPicker({ bulan, hariIni }: { bulan: string; hariIni: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-10 min-w-37 items-center justify-between gap-3 border px-4 text-sm">
        {labelBulan(bulan)}
        <ChevronDown className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        {daftarBulan(hariIni).map((b) => (
          <DropdownMenuItem key={b} asChild>
            <Link href={`/?bulan=${b}`} aria-current={b === bulan ? "page" : undefined} className="aria-[current=page]:font-semibold">
              {labelBulan(b)}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
