/**
 * Concurrency-safe human-readable document numbers (QA fix #8).
 *
 * A single atomic statement — INSERT ... ON CONFLICT DO UPDATE ... RETURNING —
 * increments a per-(scope, financial year) row in "DocumentCounter". Postgres
 * takes a row lock on conflict, so concurrent callers are serialised and never
 * receive the same value. When called with a transaction client, the increment
 * commits or rolls back together with the document it numbers, which keeps
 * invoice series gap-free as GST Rule 46 expects.
 *
 * Never derive numbers from count() + 1.
 */
import type { CounterScope } from "@prisma/client";

export type { CounterScope };

/** Parameterised SQL ($1 = scope, $2 = fiscal year). Exported for DB tests. */
export const NEXT_COUNTER_SQL = `
INSERT INTO "DocumentCounter" ("scope", "fiscalYear", "value")
VALUES ($1::"CounterScope", $2::int, 1)
ON CONFLICT ("scope", "fiscalYear")
DO UPDATE SET "value" = "DocumentCounter"."value" + 1
RETURNING "value"`;

/** Minimal surface of PrismaClient / Prisma.TransactionClient we need. */
export interface RawQueryClient {
  $queryRawUnsafe<T = unknown>(query: string, ...values: unknown[]): Promise<T>;
}

const IST_OFFSET_MS = 330 * 60 * 1000;

/** Indian financial year (April–March) start year, evaluated in IST. */
export function fiscalYearOf(date: Date = new Date()): number {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const year = ist.getUTCFullYear();
  return ist.getUTCMonth() >= 3 ? year : year - 1;
}

/** FY 2026-27 => "2627". */
export function fiscalYearLabel(fy: number): string {
  return `${String(fy % 100).padStart(2, "0")}${String((fy + 1) % 100).padStart(2, "0")}`;
}

const FORMATS: Record<CounterScope, { prefix: string; sep: string; pad: number; maxLength?: number }> = {
  QUOTE: { prefix: "AUT-Q", sep: "-", pad: 5 },
  PROJECT: { prefix: "PRJ", sep: "-", pad: 4 },
  ORDER: { prefix: "ORD", sep: "-", pad: 6 },
  TICKET: { prefix: "TKT", sep: "-", pad: 6 },
  // GST Rule 46: max 16 chars, only alphanumerics, '-' and '/'.
  INVOICE: { prefix: "AUT", sep: "/", pad: 6, maxLength: 16 },
};

export function formatDocumentNumber(scope: CounterScope, fiscalYear: number, value: number): string {
  if (!Number.isSafeInteger(value) || value < 1) throw new Error(`invalid counter value ${value}`);
  const f = FORMATS[scope];
  const out = [f.prefix, fiscalYearLabel(fiscalYear), String(value).padStart(f.pad, "0")].join(f.sep);
  if (f.maxLength && out.length > f.maxLength) {
    throw new Error(`${scope} number "${out}" exceeds ${f.maxLength} characters`);
  }
  return out;
}

export async function nextCounterValue(db: RawQueryClient, scope: CounterScope, fiscalYear: number): Promise<number> {
  const rows = await db.$queryRawUnsafe<Array<{ value: number | bigint }>>(NEXT_COUNTER_SQL, scope, fiscalYear);
  const raw = rows[0]?.value;
  if (raw === undefined) throw new Error(`DocumentCounter increment returned no row for ${scope}/${fiscalYear}`);
  return Number(raw);
}

/**
 * Allocate the next number for `scope`. Pass the `tx` from prisma.$transaction
 * so the number is only consumed if the document is actually created.
 */
export async function nextDocumentNumber(
  db: RawQueryClient,
  scope: CounterScope,
  now: Date = new Date(),
): Promise<{ number: string; fiscalYear: number; value: number }> {
  const fiscalYear = fiscalYearOf(now);
  const value = await nextCounterValue(db, scope, fiscalYear);
  return { number: formatDocumentNumber(scope, fiscalYear, value), fiscalYear, value };
}
