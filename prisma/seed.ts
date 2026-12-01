/**
 * Idempotent seed: safe to run repeatedly (`npx prisma db seed`).
 *
 * Seeds reference data the app cannot run without:
 *   - first ADMIN user (ADMIN_EMAIL)
 *   - estimator rate card (indicative launch prices — Autrix staff should
 *     review and edit them in /admin before go-live; the estimator always
 *     reads live rates from this table)
 *   - AMC plans
 *   - shop categories
 *   - the Experience Center demo project / room / devices used by /demo
 *
 * CMS content (blog, solutions, spaces, case studies) is imported from the live
 * site by `npm run migrate:seo -- --import`, not invented here.
 */
import "dotenv/config";
import type { DeviceType, PropertyType, Prisma, QuantityBasis, Solution } from "@prisma/client";
import { nextDocumentNumber } from "../src/lib/ids";
import { rupeesToPaise } from "../src/lib/money";
import { createPrismaClient } from "../src/lib/prisma-factory";
import { buildDeviceTopic } from "../src/lib/validators/iot";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required to seed");
const prisma = createPrismaClient(databaseUrl);

const HOUSES: PropertyType[] = ["INDEPENDENT_HOUSE", "VILLA", "FARMHOUSE", "BUILDER_FLOOR"];

type RateSeed = {
  code: string;
  solution: Solution | null;
  name: string;
  rupees: string;
  basis: QuantityBasis;
  perBasis?: number;
  retrofitBps?: number;
  propertyTypes?: PropertyType[];
  hsn?: string;
};

const RATE_CARD: RateSeed[] = [
  // Core (solution = null): included whenever any solution is selected
  { code: "CORE-HUB", solution: null, name: "Autrix central automation hub", rupees: "28000", basis: "PER_PROPERTY", hsn: "8517" },
  { code: "CORE-PROG", solution: null, name: "Installation, programming & commissioning", rupees: "2500", basis: "PER_ROOM", retrofitBps: 2000, hsn: "998739" },
  // Smart Lighting
  { code: "LGT-PANEL-4M", solution: "SMART_LIGHTING", name: "Smart touch switch panel (4-module)", rupees: "6500", basis: "PER_ROOM", perBasis: 2, retrofitBps: 1000, hsn: "8536" },
  { code: "LGT-DIMMER", solution: "SMART_LIGHTING", name: "Smart dimmer module", rupees: "4200", basis: "PER_ROOM", hsn: "8536" },
  { code: "LGT-SCENE", solution: "SMART_LIGHTING", name: "Scene keypad (6 scenes)", rupees: "5500", basis: "PER_PROPERTY", perBasis: 2, hsn: "8536" },
  // Smart Climate
  { code: "CLM-IR", solution: "SMART_CLIMATE", name: "Smart AC / IR climate controller", rupees: "3800", basis: "PER_ROOM", hsn: "8537" },
  { code: "CLM-SENSOR", solution: "SMART_CLIMATE", name: "Temperature & humidity sensor", rupees: "2200", basis: "PER_ROOM", hsn: "9025" },
  // Motorized Gate
  { code: "GATE-MOTOR", solution: "MOTORIZED_GATE", name: "Sliding/swing gate motor (up to 800 kg)", rupees: "65000", basis: "PER_PROPERTY", propertyTypes: HOUSES, hsn: "8501" },
  { code: "GATE-CTRL", solution: "MOTORIZED_GATE", name: "Gate smart controller + safety photocells", rupees: "12000", basis: "PER_PROPERTY", propertyTypes: HOUSES, hsn: "8537" },
  // Motorized Porch
  { code: "PORCH-MOTOR", solution: "MOTORIZED_PORCH", name: "Motorized porch shutter / awning", rupees: "48000", basis: "PER_PROPERTY", propertyTypes: HOUSES, retrofitBps: 1000, hsn: "8501" },
  // Curtains & Blinds
  { code: "CRT-TRACK", solution: "CURTAINS_BLINDS", name: "Motorized curtain track (up to 10 ft) with motor", rupees: "22000", basis: "PER_ROOM", retrofitBps: 500, hsn: "8501" },
  // Safety & Security
  { code: "SEC-CAM", solution: "SAFETY_SECURITY", name: "4MP IP camera (indoor/outdoor)", rupees: "7500", basis: "PER_PROPERTY", perBasis: 4, hsn: "8525" },
  { code: "SEC-NVR", solution: "SAFETY_SECURITY", name: "8-channel NVR with 2 TB storage", rupees: "18000", basis: "PER_PROPERTY", hsn: "8521" },
  { code: "SEC-LOCK", solution: "SAFETY_SECURITY", name: "Smart fingerprint door lock", rupees: "24000", basis: "PER_PROPERTY", hsn: "8301" },
  { code: "SEC-VDP", solution: "SAFETY_SECURITY", name: "Video door phone", rupees: "16000", basis: "PER_PROPERTY", hsn: "8517" },
  // Home Cinema
  { code: "CIN-AV", solution: "HOME_CINEMA", name: "5.1 AV receiver & speaker package", rupees: "350000", basis: "PER_PROPERTY", hsn: "8518" },
  { code: "CIN-PROJ", solution: "HOME_CINEMA", name: "4K projector with 120\" screen", rupees: "180000", basis: "PER_PROPERTY", hsn: "8528" },
  { code: "CIN-SCENE", solution: "HOME_CINEMA", name: "Cinema lighting scenes & one-touch control", rupees: "15000", basis: "PER_PROPERTY", hsn: "8537" },
  // Smart Sensors
  { code: "SNS-MOTION", solution: "SMART_SENSORS", name: "Motion / occupancy sensor", rupees: "3200", basis: "PER_ROOM", hsn: "8531" },
  { code: "SNS-DOOR", solution: "SMART_SENSORS", name: "Door / window contact sensor", rupees: "1800", basis: "PER_PROPERTY", perBasis: 2, hsn: "8531" },
  { code: "SNS-SMOKE", solution: "SMART_SENSORS", name: "Smoke & gas detector", rupees: "3500", basis: "PER_PROPERTY", hsn: "8531" },
  { code: "SNS-LEAK", solution: "SMART_SENSORS", name: "Water leak sensor", rupees: "2800", basis: "PER_PROPERTY", hsn: "8531" },
];

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL ?? "admin@autrix.in").toLowerCase();
  return prisma.user.upsert({
    where: { email },
    create: { email, name: "Autrix Admin", role: "ADMIN", emailVerified: new Date() },
    update: { role: "ADMIN", isActive: true },
  });
}

async function seedRateCard() {
  for (const [i, r] of RATE_CARD.entries()) {
    const meta = {
      solution: r.solution,
      name: r.name,
      quantityBasis: r.basis,
      quantityPerBasis: r.perBasis ?? 1,
      retrofitSurchargeBps: r.retrofitBps ?? 0,
      propertyTypes: r.propertyTypes ?? [],
      hsnCode: r.hsn ?? null,
      sortOrder: i,
    };
    // Prices are only set on create so admin edits survive re-seeding.
    await prisma.rateCardItem.upsert({
      where: { code: r.code },
      create: { code: r.code, unitPricePaise: rupeesToPaise(r.rupees), ...meta },
      update: meta,
    });
  }
}

async function seedAmcPlans() {
  const plans = [
    { code: "AMC-ESSENTIAL", name: "Essential Care", rupees: "12000", slaHours: 48, visitsPerYear: 2,
      features: ["48-hr on-site SLA", "2 preventive visits / year", "Remote diagnostics", "Firmware updates"] },
    { code: "AMC-PREMIUM", name: "Premium Care", rupees: "24000", slaHours: 24, visitsPerYear: 4,
      features: ["24-hr priority SLA", "4 preventive visits / year", "24×7 gateway monitoring", "Free scene re-programming"] },
  ];
  for (const p of plans) {
    await prisma.amcPlan.upsert({
      where: { code: p.code },
      create: { code: p.code, name: p.name, pricePaise: rupeesToPaise(p.rupees), slaHours: p.slaHours, visitsPerYear: p.visitsPerYear, features: p.features },
      update: { name: p.name, slaHours: p.slaHours, visitsPerYear: p.visitsPerYear, features: p.features },
    });
  }
}

async function seedCategories() {
  const cats = [
    ["hubs-gateways", "Hubs & Gateways"], ["switches-dimmers", "Smart Switches & Dimmers"],
    ["sensors", "Sensors"], ["locks-security", "Locks & Security"],
    ["curtain-motors", "Curtain & Blind Motors"], ["climate", "Climate Control"],
  ] as const;
  for (const [i, [slug, name]] of cats.entries()) {
    await prisma.productCategory.upsert({ where: { slug }, create: { slug, name, sortOrder: i }, update: { name, sortOrder: i } });
  }
}

async function seedDemoProject(adminId: string) {
  const homeId = process.env.IOT_DEMO_HOME_ID ?? "experience_center";
  const roomSlug = process.env.IOT_DEMO_ROOM ?? "demo_room_01";

  const project = await prisma.$transaction(async (tx) => {
    const existing = await tx.project.findUnique({ where: { iotHomeId: homeId } });
    if (existing) return existing;
    const { number } = await nextDocumentNumber(tx, "PROJECT");
    return tx.project.create({
      data: {
        projectCode: number, name: "Autrix Experience Center", clientId: adminId, managerId: adminId,
        iotHomeId: homeId, siteAddress: "Surajmal Vihar, Delhi 110092", status: "HANDED_OVER",
      },
    });
  });

  const room = await prisma.room.upsert({
    where: { projectId_slug: { projectId: project.id, slug: roomSlug } },
    create: { projectId: project.id, slug: roomSlug, name: "Experience Lounge" },
    update: {},
  });

  const gatewayId = "xc-gw-01";
  await prisma.gateway.upsert({
    where: { gatewayId },
    create: { gatewayId, projectId: project.id, name: "Experience Center Hub" },
    update: {},
  });

  const devices: Array<{ slug: string; name: string; type: DeviceType; capabilities: Prisma.InputJsonObject }> = [
    { slug: "ceiling-light", name: "Ceiling Lights", type: "DIMMER", capabilities: { dimmable: true, min: 0, max: 100 } },
    { slug: "cove-light", name: "Cove RGB Strip", type: "RGB_LIGHT", capabilities: { dimmable: true, color: true } },
    { slug: "curtain", name: "Main Curtain", type: "CURTAIN", capabilities: { position: true, min: 0, max: 100 } },
    { slug: "ac", name: "Air Conditioner", type: "AC", capabilities: { minTemp: 16, maxTemp: 30, modes: ["cool", "dry", "fan", "auto"] } },
    { slug: "projector", name: "Cinema Projector", type: "PROJECTOR", capabilities: { power: true } },
    { slug: "motion", name: "Motion Sensor", type: "MOTION_SENSOR", capabilities: { readOnly: true } },
  ];
  for (const d of devices) {
    const mqttTopic = buildDeviceTopic(homeId, roomSlug, d.slug);
    await prisma.device.upsert({
      where: { mqttTopic },
      create: { projectId: project.id, roomId: room.id, gatewayId, name: d.name, type: d.type, mqttTopic, capabilities: d.capabilities },
      update: { name: d.name, capabilities: d.capabilities },
    });
  }
  return project;
}

async function main() {
  const admin = await seedAdmin();
  await seedRateCard();
  await seedAmcPlans();
  await seedCategories();
  const demo = await seedDemoProject(admin.id);
  console.log(`✔ seeded: admin=${admin.email}, rate card=${RATE_CARD.length} items, demo project=${demo.projectCode}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
