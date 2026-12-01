/**
 * Applies the real prisma/migrations SQL to an in-process Postgres (PGlite)
 * and verifies the database-level guarantees behind the QA fixes.
 *
 * Note: PGlite is single-connection, so "concurrent" calls here are
 * serialised by the engine. This proves the SQL is correct; true multi-
 * connection race tests run against Neon in Phase 4.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NEXT_COUNTER_SQL, nextDocumentNumber, type RawQueryClient } from "@/lib/ids";

const migrationsDir = path.resolve(__dirname, "../../prisma/migrations");
let db: PGlite;

/** Adapts PGlite to the RawQueryClient surface used by src/lib/ids.ts. */
const asRawClient = (pg: PGlite): RawQueryClient => ({
  async $queryRawUnsafe<T>(query: string, ...values: unknown[]) {
    return (await pg.query(query, values)).rows as T;
  },
});

async function rejects(sql: string, params: unknown[] = []): Promise<string> {
  try {
    await db.query(sql, params);
  } catch (err) {
    return String((err as Error).message);
  }
  throw new Error(`expected SQL to fail: ${sql}`);
}

beforeAll(async () => {
  db = new PGlite();
  const dirs = readdirSync(migrationsDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  for (const dir of dirs) await db.exec(readFileSync(path.join(migrationsDir, dir, "migration.sql"), "utf8"));

  await db.exec(`
    INSERT INTO "User" (id, email, role, "updatedAt") VALUES ('u1', 'c@x.in', 'CLIENT', now());
    INSERT INTO "Project" (id, "projectCode", name, "clientId", "iotHomeId", "siteAddress", "updatedAt")
      VALUES ('p1', 'PRJ-2627-0001', 'Villa', 'u1', 'home1', 'Delhi', now());
    INSERT INTO "Gateway" (id, "gatewayId", "projectId", "updatedAt") VALUES ('g1', 'gw-1', 'p1', now());
    INSERT INTO "Lead" (id, name, phone, "updatedAt") VALUES ('l1', 'Asha', '+919800000000', now());
  `);
});

afterAll(async () => db?.close());

describe("DocumentCounter (QA fix #8)", () => {
  it("hands out strictly unique, gap-free values per scope + FY", async () => {
    const client = asRawClient(db);
    const when = new Date("2026-12-01T00:00:00Z");
    const results = await Promise.all(Array.from({ length: 50 }, () => nextDocumentNumber(client, "ORDER", when)));
    const values = results.map((r) => r.value).sort((a, b) => a - b);
    expect(values).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
    expect(new Set(results.map((r) => r.number)).size).toBe(50);
  });

  it("keeps independent series per scope and per financial year", async () => {
    const q = await db.query<{ value: number }>(NEXT_COUNTER_SQL, ["QUOTE", 2026]);
    const nextFy = await db.query<{ value: number }>(NEXT_COUNTER_SQL, ["ORDER", 2027]);
    expect(q.rows[0]?.value).toBe(1);
    expect(nextFy.rows[0]?.value).toBe(1);
  });

  it("rolls back with the enclosing transaction (no gaps on failure)", async () => {
    await db.query(NEXT_COUNTER_SQL, ["INVOICE", 2026]);
    await db.transaction(async (tx) => {
      await tx.query(NEXT_COUNTER_SQL, ["INVOICE", 2026]);
      await tx.rollback();
    });
    const r = await db.query<{ value: number }>(NEXT_COUNTER_SQL, ["INVOICE", 2026]);
    expect(r.rows[0]?.value).toBe(2);
  });
});

describe("Quote revisions (QA fix #4)", () => {
  it("allows many versions per lead but only one active", async () => {
    const insert = (id: string, version: number, active: boolean) =>
      db.query(
        `INSERT INTO "Quote" (id, "quoteNumber", "leadId", version, "isActive", "subtotalPaise", "taxablePaise", "gstPaise", "totalPaise", "updatedAt")
         VALUES ($1, $2, 'l1', $3, $4, 100, 100, 18, 118, now())`,
        [id, `Q-${id}`, version, active],
      );
    await insert("q1", 1, false);
    await insert("q2", 2, true);
    expect(await rejects(`INSERT INTO "Quote" (id, "quoteNumber", "leadId", version, "isActive", "subtotalPaise", "taxablePaise", "gstPaise", "totalPaise", "updatedAt")
      VALUES ('q3', 'Q-q3', 'l1', 3, true, 1, 1, 0, 1, now())`)).toMatch(/Quote_one_active_per_lead/);
    expect(await rejects(`INSERT INTO "Quote" (id, "quoteNumber", "leadId", version, "isActive", "subtotalPaise", "taxablePaise", "gstPaise", "totalPaise", "updatedAt")
      VALUES ('q4', 'Q-q4', 'l1', 2, false, 1, 1, 0, 1, now())`)).toMatch(/Quote_leadId_version_key/);
  });
});

describe("Stock & money constraints (QA fix #3)", () => {
  beforeAll(async () => {
    await db.exec(`INSERT INTO "Product" (id, sku, slug, name, description, "pricePaise", "hsnCode", stock, "updatedAt")
      VALUES ('pr1', 'SKU1', 'hub', 'Hub', 'd', 2800000, '8517', 2, now())`);
  });

  it("guarded decrement (stock >= qty) only succeeds while stock lasts", async () => {
    const dec = (qty: number) =>
      db.query(`UPDATE "Product" SET stock = stock - $1 WHERE id = 'pr1' AND stock >= $1`, [qty]);
    expect((await dec(2)).affectedRows).toBe(1);
    expect((await dec(1)).affectedRows).toBe(0);
  });

  it("CHECK blocks negative stock even if application code regresses", async () => {
    expect(await rejects(`UPDATE "Product" SET stock = -1 WHERE id = 'pr1'`)).toMatch(/Product_stock_non_negative/);
  });

  it("rejects inconsistent GST splits on orders", async () => {
    expect(
      await rejects(`INSERT INTO "Order" (id, "orderNumber", email, phone, "customerName", "shippingAddress", "placeOfSupplyStateCode",
        "subtotalPaise", "taxablePaise", "cgstPaise", "sgstPaise", "gstPaise", "totalPaise", "updatedAt")
        VALUES ('o1', 'ORD-1', 'a@b.in', '+91', 'A', '{}', '07', 1000, 1000, 90, 80, 180, 1180, now())`),
    ).toMatch(/Order_gst_split_consistent/);
  });

  it("caps invoice numbers at 16 characters", async () => {
    expect(
      await rejects(`INSERT INTO "Invoice" (id, "invoiceNumber", "fiscalYear", "buyerName", "buyerAddress", "placeOfSupplyStateCode", lines,
        "taxablePaise", "gstPaise", "totalPaise") VALUES ('i1', 'AUT/2627/00000001', 2026, 'A', '{}', '07', '[]', 0, 0, 0)`),
    ).toMatch(/Invoice_number_max_16/);
  });
});

describe("Webhook idempotency (QA fix #3)", () => {
  it("rejects a replayed providerEventId", async () => {
    const sql = `INSERT INTO "WebhookEvent" (id, provider, "providerEventId", "eventType", payload) VALUES ($1, 'RAZORPAY', 'evt_123', 'payment.captured', '{}')`;
    await db.query(sql, ["w1"]);
    expect(await rejects(sql, ["w2"])).toMatch(/WebhookEvent_providerEventId_key/);
  });
});

describe("IoT alert dedup (QA fix #2)", () => {
  const insertTicket = (id: string, status = "OPEN", source = "IOT_AUTO_ALERT", key: string | null = "iot:p1:gw-1") =>
    db.query(
      `INSERT INTO "SupportTicket" (id, "ticketNumber", "projectId", "gatewayId", source, status, subject, description, "slaDueAt", "openAlertKey", "updatedAt")
       VALUES ($1, $2, 'p1', 'gw-1', $3::"TicketSource", $4::"TicketStatus", 'Gateway offline', 'd', now() + interval '48 hours', $5, now())`,
      [id, `TKT-${id}`, source, status, key],
    );

  it("allows only one open auto-alert per project + gateway", async () => {
    await insertTicket("t1");
    await expect(insertTicket("t2")).rejects.toThrow(/SupportTicket_openAlertKey_key/);
  });

  it("allows a new alert once the previous one is resolved (key cleared)", async () => {
    await db.query(`UPDATE "SupportTicket" SET status = 'RESOLVED', "openAlertKey" = NULL WHERE id = 't1'`);
    await expect(insertTicket("t3")).resolves.toBeDefined();
  });

  it("forbids a dedup key on resolved or non-IoT tickets", async () => {
    expect(await rejects(`UPDATE "SupportTicket" SET status = 'RESOLVED' WHERE id = 't3'`)).toMatch(/open_alert_key_scope/);
    await expect(insertTicket("t4", "OPEN", "CLIENT_PORTAL", "iot:p1:gw-2")).rejects.toThrow(/open_alert_key_scope/);
  });
});

describe("Device topics (QA fix #7)", () => {
  const insertDevice = (id: string, topic: string) =>
    db.query(
      `INSERT INTO "Device" (id, "projectId", name, type, "mqttTopic", "updatedAt") VALUES ($1, 'p1', 'Light', 'LIGHT', $2, now())`,
      [id, topic],
    );

  it("enforces globally unique topics", async () => {
    await insertDevice("d1", "autrix/home1/hall/light");
    await expect(insertDevice("d2", "autrix/home1/hall/light")).rejects.toThrow(/Device_mqttTopic_key/);
  });

  it("rejects topics outside the namespace or containing wildcards", async () => {
    await expect(insertDevice("d3", "home1/hall/light")).rejects.toThrow(/Device_mqtt_topic_namespace/);
    await expect(insertDevice("d4", "autrix/home1/+/light")).rejects.toThrow(/Device_mqtt_topic_namespace/);
  });
});

describe("CMS slugs (QA fix #6)", () => {
  it("scopes service slugs by section (/solutions vs /services)", async () => {
    const sql = `INSERT INTO "ServicePage" (id, section, slug, title, body, "updatedAt") VALUES ($1, $2::"ServiceSection", 'home-cinema', 'T', 'b', now())`;
    await db.query(sql, ["s1", "SOLUTIONS"]);
    await db.query(sql, ["s2", "SERVICES"]);
    expect(await rejects(sql, ["s3", "SOLUTIONS"])).toMatch(/ServicePage_section_slug_key/);
  });
});
