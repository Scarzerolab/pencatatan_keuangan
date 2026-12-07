import { expect, test } from "bun:test";
import { formatBertanda, formatRupiah, formatSingkat, parseRupiahInput } from "./money";

test("formats Rupiah", () => {
  expect(formatRupiah(4655000)).toBe("Rp 4.655.000");
  expect(formatRupiah(0)).toBe("Rp 0");
  expect(formatRupiah(-150000)).toBe("– Rp 150.000");
});

test("formats a signed amount by jenis", () => {
  expect(formatBertanda(487500, "pengeluaran")).toBe("– Rp 487.500");
  expect(formatBertanda(500000, "pemasukan")).toBe("+ Rp 500.000");
});

test("formats short axis labels", () => {
  expect(formatSingkat(2_000_000)).toBe("2 jt");
  expect(formatSingkat(2_500_000)).toBe("2,5 jt");
  expect(formatSingkat(500_000)).toBe("500 rb");
  expect(formatSingkat(0)).toBe("0");
});

test.each([
  ["Rp 487.500", 487500], ["487500", 487500], ["487,500", 487500], ["1.250.000,00", 1250000],
  ["Rp448.992", 448992], ["", null], ["-5", null], ["abc", null], ["0", null],
  ["1250000,00", 1250000], ["50000.00", 50000], ["Rp 25000,00", 25000], ["487,50", 487],
] as const)("parses %p", (input, out) => {
  expect(parseRupiahInput(input)).toBe(out);
});
