/**
 * Server-side environment, validated with Zod on first access (not at import,
 * so `next build` and unit tests don't require every integration secret).
 * Integration modules call `requireEnv("RAZORPAY_KEY_SECRET")` etc. so a
 * missing secret fails loudly at the call site instead of silently.
 */
import "server-only";
import { z } from "zod";

const optional = z.string().trim().min(1).optional();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_SITE_URL: z.url().default("https://autrix.in"),

  // Database (Neon)
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: optional,

  // Auth.js
  AUTH_SECRET: z.string().min(32),
  AUTH_URL: z.url().optional(),
  OTP_HMAC_SECRET: optional,

  // IoT
  IOT_JWT_PRIVATE_KEY: optional,
  IOT_JWT_KID: optional,
  IOT_JWT_ISSUER: z.string().default("https://autrix.in"),
  IOT_JWT_AUDIENCE: z.string().default("iot.autrix.in"),
  NEXT_PUBLIC_IOT_WSS_URL: z.url().default("wss://iot.autrix.in/mqtt"),
  IOT_BRIDGE_URL: z.url().default("https://api-iot.autrix.in"),
  IOT_WEBHOOK_SECRET: optional,
  IOT_DEMO_HOME_ID: z.string().default("experience_center"),
  IOT_DEMO_ROOM: z.string().default("demo_room_01"),

  // Storage
  BLOB_READ_WRITE_TOKEN: optional,
  R2_ACCOUNT_ID: optional,
  R2_ACCESS_KEY_ID: optional,
  R2_SECRET_ACCESS_KEY: optional,
  R2_BUCKET_PRIVATE: optional,
  R2_BUCKET_PUBLIC: optional,
  NEXT_PUBLIC_MEDIA_BASE_URL: z.url().default("https://media.autrix.in"),

  // Payments
  RAZORPAY_KEY_ID: optional,
  RAZORPAY_KEY_SECRET: optional,
  RAZORPAY_WEBHOOK_SECRET: optional,
  NEXT_PUBLIC_RAZORPAY_KEY_ID: optional,

  // Comms
  RESEND_API_KEY: optional,
  EMAIL_FROM: z.string().default("Autrix <hello@autrix.in>"),
  WHATSAPP_PHONE_NUMBER_ID: optional,
  WHATSAPP_ACCESS_TOKEN: optional,
  WHATSAPP_ADMIN_NUMBERS: optional,
  SMS_PROVIDER_API_KEY: optional,

  // Business identity (invoices)
  COMPANY_GSTIN: optional,
  COMPANY_LEGAL_NAME: z.string().default("Autrix"),
  COMPANY_ADDRESS: z.string().default("Surajmal Vihar, Delhi 110092"),

  // Ops
  CRON_SECRET: optional,
  ADMIN_EMAIL: optional,
});

export type ServerEnv = z.infer<typeof envSchema>;
type OptionalKey = { [K in keyof ServerEnv]-?: undefined extends ServerEnv[K] ? K : never }[keyof ServerEnv];

let cached: ServerEnv | undefined;

export function env(): ServerEnv {
  if (!cached) {
    const parsed = envSchema.safeParse(process.env);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
      throw new Error(`Invalid server environment:\n${issues}`);
    }
    cached = parsed.data;
  }
  return cached;
}

export function requireEnv<K extends OptionalKey>(key: K): NonNullable<ServerEnv[K]> {
  const value = env()[key];
  if (value === undefined || value === null || value === "") {
    throw new Error(`Missing required environment variable ${String(key)}`);
  }
  return value as NonNullable<ServerEnv[K]>;
}
