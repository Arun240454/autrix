/**
 * MQTT topic validation (QA fix #7).
 *
 * Topic layout:  autrix/{iotHomeId}/{roomSlug}/{deviceSlug}
 *   - commands:  {topic}/set      (published by apps, subscribed by gateway)
 *   - state:     {topic}/state    (published by gateway, retained)
 * Devices store the base topic; suffixes are appended by the bridge/clients.
 */
import { z } from "zod";

export const TOPIC_ROOT = "autrix";
/** Lowercase alphanumerics, '_' and '-'. No MQTT wildcards, no '/', no '$'. */
export const TOPIC_SEGMENT_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;
export const MAX_TOPIC_LENGTH = 200;

export const topicSegmentSchema = z
  .string()
  .regex(TOPIC_SEGMENT_RE, "must be 1-64 chars of a-z, 0-9, '_' or '-' and start with a letter/digit");

export function topicPrefixFor(iotHomeId: string): string {
  topicSegmentSchema.parse(iotHomeId);
  return `${TOPIC_ROOT}/${iotHomeId}/`;
}

/** Zod schema for a device base topic belonging to the given home. */
export function mqttTopicSchema(iotHomeId: string) {
  const prefix = topicPrefixFor(iotHomeId);
  return z
    .string()
    .max(MAX_TOPIC_LENGTH)
    .refine((t) => t.startsWith(prefix), { message: `topic must start with "${prefix}"` })
    .refine(
      (t) => {
        const rest = t.slice(prefix.length).split("/");
        return rest.length >= 1 && rest.length <= 3 && rest.every((s) => TOPIC_SEGMENT_RE.test(s));
      },
      { message: "topic must have 1-3 valid segments after the home prefix (no wildcards or empty levels)" },
    )
    .refine((t) => !/\/(set|state)$/.test(t), {
      message: "store the base topic; '/set' and '/state' suffixes are reserved",
    });
}

export function buildDeviceTopic(iotHomeId: string, roomSlug: string, deviceSlug: string): string {
  const topic = `${topicPrefixFor(iotHomeId)}${topicSegmentSchema.parse(roomSlug)}/${topicSegmentSchema.parse(deviceSlug)}`;
  return mqttTopicSchema(iotHomeId).parse(topic);
}

/** Convert a display name to an MQTT-safe segment ("Living Room #2" => "living-room-2"). */
export function toTopicSegment(name: string): string {
  const slug = name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return topicSegmentSchema.parse(slug || "x");
}

export const deviceTypeSchema = z.enum([
  "LIGHT", "DIMMER", "RGB_LIGHT", "FAN", "AC", "THERMOSTAT", "CURTAIN", "BLIND", "GATE",
  "PORCH_SHUTTER", "LOCK", "CAMERA", "VIDEO_DOORBELL", "MOTION_SENSOR", "DOOR_SENSOR",
  "SMOKE_SENSOR", "LEAK_SENSOR", "TEMP_HUMIDITY_SENSOR", "SCENE_KEYPAD", "AV_RECEIVER",
  "PROJECTOR", "SCREEN", "OTHER",
]);

/** Device provisioning payload, validated against its project's home id. */
export function deviceProvisionSchema(project: { id: string; iotHomeId: string }) {
  return z.object({
    projectId: z.literal(project.id),
    roomId: z.string().min(1).optional(),
    gatewayId: z.string().min(1).max(64).optional(),
    productId: z.string().min(1).optional(),
    name: z.string().trim().min(1).max(80),
    type: deviceTypeSchema,
    mqttTopic: mqttTopicSchema(project.iotHomeId),
    capabilities: z.record(z.string(), z.unknown()).default({}),
    serialNumber: z.string().trim().min(1).max(64).optional(),
  });
}
