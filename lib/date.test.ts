import { expect, test } from "bun:test";
import { daftarBulan, formatTanggal, hariIniWIB, labelBulan, parseBulan, parseTampil, rentangBulan } from "./date";

test("today follows Asia/Jakarta", () => {
  expect(hariIniWIB(new Date("2026-10-31T18:30:00Z"))).toBe("2026-11-01");
});

test("parseBulan falls back to the current month", () => {
  expect(parseBulan("2026-10", "2026-12-07")).toBe("2026-10");
  for (const bad of [undefined, "2026-13", "abc", "2026-1", "0000-01"])
    expect(parseBulan(bad, "2026-12-07")).toBe("2026-12");
});

test("parseTampil defaults to 8 and clamps to 1000", () => {
  expect(parseTampil(undefined)).toBe(8);
  expect(parseTampil("16")).toBe(16);
  expect(parseTampil("-5")).toBe(8);
  expect(parseTampil("0")).toBe(8);
  expect(parseTampil("99999")).toBe(1000);
});

test("month range, labels and list", () => {
  expect(rentangBulan("2026-12")).toEqual({ awal: "2026-12-01", akhir: "2027-01-01" });
  expect(labelBulan("2026-10")).toBe("Oktober 2026");
  expect(daftarBulan("2026-02-10", 3)).toEqual(["2026-02", "2026-01", "2025-12"]);
  expect(daftarBulan("2026-12-07")).toHaveLength(12);
  expect(formatTanggal("2026-10-30")).toBe("30/10/2026");
});
