const wib = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });
const namaBulan = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });

function geserBulan(bulan: string, selisih: number): string {
  const [tahun, ke] = bulan.split("-").map(Number);
  return new Date(Date.UTC(tahun, ke - 1 + selisih, 1)).toISOString().slice(0, 7);
}

export const hariIniWIB = (now: Date = new Date()): string => wib.format(now);

export const parseBulan = (param: string | undefined, hariIni: string): string =>
  param && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(param) ? param : hariIni.slice(0, 7);

export function parseTampil(param: string | undefined): number {
  const n = /^\d+$/.test(param ?? "") ? Number(param) : 0;
  return n > 0 ? Math.min(n, 1000) : 8;
}

export const rentangBulan = (bulan: string): { awal: string; akhir: string } =>
  ({ awal: `${bulan}-01`, akhir: `${geserBulan(bulan, 1)}-01` });

export const labelBulan = (bulan: string): string => namaBulan.format(new Date(`${bulan}-01T00:00:00Z`));

export const daftarBulan = (hariIni: string, n = 12): string[] =>
  Array.from({ length: n }, (_, i) => geserBulan(hariIni.slice(0, 7), -i));

export const formatTanggal = (iso: string): string => iso.split("-").reverse().join("/");
