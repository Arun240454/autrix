import { describe, expect, it } from "vitest";
import {
  MAX_PAISE,
  MoneyError,
  applyBps,
  assertPaise,
  computeGst,
  computeInvoiceTotals,
  formatINR,
  lineTotal,
  rupeesToPaise,
} from "@/lib/money";

describe("assertPaise", () => {
  it("accepts integers in range", () => {
    expect(() => assertPaise(0)).not.toThrow();
    expect(() => assertPaise(MAX_PAISE)).not.toThrow();
  });
  it.each([0.5, -1, MAX_PAISE + 1, Number.NaN, Infinity])("rejects %s", (v) => {
    expect(() => assertPaise(v)).toThrow(MoneyError);
  });
});

describe("applyBps", () => {
  it("rounds half up to the paisa", () => {
    expect(applyBps(10_000, 1800)).toBe(1800);
    // 1 paisa * 18% = 0.18 -> 0 ; 3 paise * 18% = 0.54 -> 1
    expect(applyBps(1, 1800)).toBe(0);
    expect(applyBps(3, 1800)).toBe(1);
    // exactly .5 rounds up: 25 * 2% = 0.5
    expect(applyBps(25, 200)).toBe(1);
  });
});

describe("computeGst", () => {
  it("splits intra-state (Delhi) 18% into CGST 9% + SGST 9%", () => {
    const g = computeGst({ taxablePaise: rupeesToPaise("100000") });
    expect(g).toMatchObject({
      isInterState: false,
      cgstPaise: 900_000,
      sgstPaise: 900_000,
      igstPaise: 0,
      gstPaise: 1_800_000,
      totalPaise: 11_800_000,
    });
  });

  it("charges IGST for inter-state supply (e.g. Noida, UP = 09)", () => {
    const g = computeGst({ taxablePaise: 999_999, placeOfSupplyStateCode: "09" });
    expect(g.isInterState).toBe(true);
    expect(g.cgstPaise + g.sgstPaise).toBe(0);
    expect(g.igstPaise).toBe(180_000); // 179999.82 -> 180000
    expect(g.totalPaise).toBe(999_999 + 180_000);
  });

  it("CGST/SGST are each rounded, and always sum to gstPaise", () => {
    for (const taxable of [1, 7, 99, 12_345, 1_000_001, 2_000_000_00]) {
      const g = computeGst({ taxablePaise: taxable });
      expect(g.cgstPaise).toBe(g.sgstPaise);
      expect(g.cgstPaise + g.sgstPaise + g.igstPaise).toBe(g.gstPaise);
      expect(g.taxablePaise + g.gstPaise).toBe(g.totalPaise);
      expect(Number.isInteger(g.gstPaise)).toBe(true);
    }
  });

  it("rejects float input", () => {
    expect(() => computeGst({ taxablePaise: 100.5 })).toThrow(MoneyError);
  });
});

describe("computeInvoiceTotals", () => {
  it("totals equal the sum of independently taxed lines (mixed rates)", () => {
    const t = computeInvoiceTotals([
      { unitPricePaise: 650_000, quantity: 6 }, // 18%
      { unitPricePaise: 12_345, quantity: 3, gstRateBps: 1200 },
      { unitPricePaise: 99, quantity: 1, gstRateBps: 500 },
    ]);
    const sum = (k: "taxablePaise" | "gstPaise" | "totalPaise") => t.lines.reduce((a, l) => a + l[k], 0);
    expect(t.taxablePaise).toBe(sum("taxablePaise"));
    expect(t.gstPaise).toBe(sum("gstPaise"));
    expect(t.totalPaise).toBe(sum("totalPaise"));
    expect(t.taxablePaise).toBe(3_900_000 + 37_035 + 99);
  });

  it("guards against int4 overflow", () => {
    expect(() => lineTotal(MAX_PAISE, 2)).toThrow(MoneyError);
  });
});

describe("rupeesToPaise / formatINR", () => {
  it.each([
    ["45000", 4_500_000],
    ["₹1,23,456.7", 12_345_670],
    ["0.05", 5],
    ["INR 999.99", 99_999],
  ])("parses %s", (input, expected) => {
    expect(rupeesToPaise(input)).toBe(expected);
  });

  it.each(["1.234", "abc", "-5", ""])("rejects %s", (input) => {
    expect(() => rupeesToPaise(input)).toThrow(MoneyError);
  });

  it("formats with Indian digit grouping", () => {
    expect(formatINR(12_345_678)).toBe("₹1,23,456.78");
    expect(formatINR(11_800_000, { showPaise: false })).toBe("₹1,18,000");
    expect(formatINR(5)).toBe("₹0.05");
    expect(formatINR(-150)).toBe("-₹1.50");
  });
});
