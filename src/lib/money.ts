/**
 * Money & GST helpers. ALL amounts are integer paise.
 *
 * - No floating-point arithmetic is ever applied to money: every operation is
 *   integer multiply + integer division with explicit half-up rounding.
 * - Tax rates are basis points (1800 = 18%).
 * - Intra-state supply (seller state == place of supply) => CGST + SGST,
 *   each computed at half the rate and rounded independently (as printed on
 *   Indian tax invoices). Inter-state => IGST at the full rate.
 */

/** Postgres int4 upper bound. Every persisted paise value must fit. */
export const MAX_PAISE = 2_147_483_647;
export const GST_STANDARD_RATE_BPS = 1800;
/** Autrix is registered in Delhi (GST state code 07). */
export const SELLER_STATE_CODE = "07";

export type Paise = number;

export class MoneyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MoneyError";
  }
}

export function assertPaise(value: number, label = "amount"): asserts value is Paise {
  if (!Number.isSafeInteger(value)) {
    throw new MoneyError(`${label} must be an integer number of paise, got ${value}`);
  }
  if (value < 0) throw new MoneyError(`${label} must not be negative, got ${value}`);
  if (value > MAX_PAISE) throw new MoneyError(`${label} exceeds MAX_PAISE (${MAX_PAISE}), got ${value}`);
}

function assertBps(bps: number): void {
  if (!Number.isSafeInteger(bps) || bps < 0 || bps > 10_000) {
    throw new MoneyError(`rate must be integer basis points in [0, 10000], got ${bps}`);
  }
}

/** Integer division of non-negative a by positive b, rounding half up. */
function divRoundHalfUp(a: number, b: number): number {
  // Both operands stay well below 2^53 (a <= MAX_PAISE * 10_000 * qty bounds checked by callers).
  return Math.floor((2 * a + b) / (2 * b));
}

/** amount * bps / 10000, rounded half-up to the paisa. */
export function applyBps(amountPaise: Paise, bps: number): Paise {
  assertPaise(amountPaise);
  assertBps(bps);
  return divRoundHalfUp(amountPaise * bps, 10_000);
}

/** Line total = unit price × quantity, overflow-checked. */
export function lineTotal(unitPricePaise: Paise, quantity: number): Paise {
  assertPaise(unitPricePaise, "unitPricePaise");
  if (!Number.isSafeInteger(quantity) || quantity < 0) {
    throw new MoneyError(`quantity must be a non-negative integer, got ${quantity}`);
  }
  const total = unitPricePaise * quantity;
  assertPaise(total, "line total");
  return total;
}

export function sumPaise(values: readonly Paise[]): Paise {
  let total = 0;
  for (const v of values) {
    assertPaise(v);
    total += v;
  }
  assertPaise(total, "sum");
  return total;
}

export interface GstBreakdown {
  taxablePaise: Paise;
  rateBps: number;
  isInterState: boolean;
  cgstPaise: Paise;
  sgstPaise: Paise;
  igstPaise: Paise;
  gstPaise: Paise;
  totalPaise: Paise;
}

export interface GstInput {
  taxablePaise: Paise;
  rateBps?: number;
  /** GST state code of the place of supply, e.g. "07" (Delhi), "09" (UP). */
  placeOfSupplyStateCode?: string;
  sellerStateCode?: string;
}

export function computeGst({
  taxablePaise,
  rateBps = GST_STANDARD_RATE_BPS,
  placeOfSupplyStateCode = SELLER_STATE_CODE,
  sellerStateCode = SELLER_STATE_CODE,
}: GstInput): GstBreakdown {
  assertPaise(taxablePaise, "taxablePaise");
  assertBps(rateBps);
  const isInterState = placeOfSupplyStateCode !== sellerStateCode;

  let cgstPaise = 0;
  let sgstPaise = 0;
  let igstPaise = 0;
  if (isInterState) {
    igstPaise = divRoundHalfUp(taxablePaise * rateBps, 10_000);
  } else {
    // Half rate each; using denominator 20_000 keeps odd bps (e.g. 25) exact.
    cgstPaise = divRoundHalfUp(taxablePaise * rateBps, 20_000);
    sgstPaise = cgstPaise;
  }
  const gstPaise = cgstPaise + sgstPaise + igstPaise;
  const totalPaise = taxablePaise + gstPaise;
  assertPaise(totalPaise, "totalPaise");
  return { taxablePaise, rateBps, isInterState, cgstPaise, sgstPaise, igstPaise, gstPaise, totalPaise };
}

export interface TaxableLine {
  unitPricePaise: Paise;
  quantity: number;
  gstRateBps?: number;
}

export interface TaxedLine extends GstBreakdown {
  unitPricePaise: Paise;
  quantity: number;
}

export interface InvoiceTotals {
  lines: TaxedLine[];
  taxablePaise: Paise;
  cgstPaise: Paise;
  sgstPaise: Paise;
  igstPaise: Paise;
  gstPaise: Paise;
  totalPaise: Paise;
}

/**
 * Tax each line independently (lines may carry different GST rates), then sum.
 * Totals are therefore always exactly the sum of the printed lines.
 */
export function computeInvoiceTotals(
  lines: readonly TaxableLine[],
  opts: { placeOfSupplyStateCode?: string; sellerStateCode?: string } = {},
): InvoiceTotals {
  const taxed: TaxedLine[] = lines.map((l) => ({
    unitPricePaise: l.unitPricePaise,
    quantity: l.quantity,
    ...computeGst({
      taxablePaise: lineTotal(l.unitPricePaise, l.quantity),
      rateBps: l.gstRateBps ?? GST_STANDARD_RATE_BPS,
      ...opts,
    }),
  }));
  return {
    lines: taxed,
    taxablePaise: sumPaise(taxed.map((l) => l.taxablePaise)),
    cgstPaise: sumPaise(taxed.map((l) => l.cgstPaise)),
    sgstPaise: sumPaise(taxed.map((l) => l.sgstPaise)),
    igstPaise: sumPaise(taxed.map((l) => l.igstPaise)),
    gstPaise: sumPaise(taxed.map((l) => l.gstPaise)),
    totalPaise: sumPaise(taxed.map((l) => l.totalPaise)),
  };
}

/**
 * Parse a rupee amount string ("1,23,456.7", "₹999", "45000") into paise
 * without touching floating point. Rejects more than 2 decimal places.
 */
export function rupeesToPaise(input: string): Paise {
  const cleaned = input.replace(/[₹,\s]/g, "").replace(/^INR/i, "");
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) throw new MoneyError(`invalid rupee amount: "${input}"`);
  const rupees = Number(match[1]);
  const fraction = Number((match[2] ?? "").padEnd(2, "0"));
  const paise = rupees * 100 + fraction;
  assertPaise(paise);
  return paise;
}

const inrGrouping = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** 12345678 => "₹1,23,456.78"; `{ paise: false }` hides ".00". */
export function formatINR(amountPaise: Paise, { showPaise = true }: { showPaise?: boolean } = {}): string {
  if (!Number.isSafeInteger(amountPaise)) throw new MoneyError(`not integer paise: ${amountPaise}`);
  const negative = amountPaise < 0;
  const abs = Math.abs(amountPaise);
  const rupees = Math.floor(abs / 100);
  const paise = abs % 100;
  const body = inrGrouping.format(rupees);
  const tail = showPaise ? `.${String(paise).padStart(2, "0")}` : "";
  return `${negative ? "-" : ""}₹${body}${tail}`;
}
