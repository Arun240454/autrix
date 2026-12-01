import { describe, expect, it, vi } from "vitest";
import {
  NEXT_COUNTER_SQL,
  fiscalYearLabel,
  fiscalYearOf,
  formatDocumentNumber,
  nextDocumentNumber,
} from "@/lib/ids";

describe("fiscalYearOf (Indian FY, IST)", () => {
  it("April 1 IST starts the new FY", () => {
    // 2027-03-31T18:29:59Z = 23:59:59 IST on 31 Mar -> FY 2026
    expect(fiscalYearOf(new Date("2027-03-31T18:29:59Z"))).toBe(2026);
    // 2027-03-31T18:30:00Z = 00:00 IST on 1 Apr -> FY 2027
    expect(fiscalYearOf(new Date("2027-03-31T18:30:00Z"))).toBe(2027);
  });
  it("labels FY 2026-27 as 2627 and FY 2099-00 as 9900", () => {
    expect(fiscalYearLabel(2026)).toBe("2627");
    expect(fiscalYearLabel(2099)).toBe("9900");
  });
});

describe("formatDocumentNumber", () => {
  it.each([
    ["QUOTE", 42, "AUT-Q-2627-00042"],
    ["PROJECT", 7, "PRJ-2627-0007"],
    ["ORDER", 123, "ORD-2627-000123"],
    ["TICKET", 1, "TKT-2627-000001"],
    ["INVOICE", 123, "AUT/2627/000123"],
  ] as const)("%s #%d -> %s", (scope, value, expected) => {
    expect(formatDocumentNumber(scope, 2026, value)).toBe(expected);
  });

  it("invoice numbers respect the GST 16-char limit", () => {
    expect(formatDocumentNumber("INVOICE", 2026, 999_999).length).toBeLessThanOrEqual(16);
    expect(() => formatDocumentNumber("INVOICE", 2026, 100_000_000)).toThrow(/16 characters/);
  });

  it("rejects non-positive values", () => {
    expect(() => formatDocumentNumber("ORDER", 2026, 0)).toThrow();
  });
});

describe("nextDocumentNumber", () => {
  it("uses the single atomic upsert statement (never count()+1)", async () => {
    const db = { $queryRawUnsafe: vi.fn().mockResolvedValue([{ value: 5n }]) };
    const res = await nextDocumentNumber(db, "TICKET", new Date("2026-12-01T00:00:00Z"));
    expect(res).toEqual({ number: "TKT-2627-000005", fiscalYear: 2026, value: 5 });
    expect(db.$queryRawUnsafe).toHaveBeenCalledWith(NEXT_COUNTER_SQL, "TICKET", 2026);
    expect(NEXT_COUNTER_SQL).toMatch(/ON CONFLICT[\s\S]+DO UPDATE[\s\S]+RETURNING/);
  });

  it("throws if the statement returns nothing", async () => {
    const db = { $queryRawUnsafe: vi.fn().mockResolvedValue([]) };
    await expect(nextDocumentNumber(db, "ORDER")).rejects.toThrow(/no row/);
  });
});
