import { describe, expect, it } from "vitest";
import { buildDeviceTopic, deviceProvisionSchema, mqttTopicSchema, toTopicSegment, topicPrefixFor } from "@/lib/validators/iot";

const HOME = "cm4x9k2p00001abcd";

describe("mqttTopicSchema", () => {
  const schema = mqttTopicSchema(HOME);

  it.each([`autrix/${HOME}/living-room/ceiling`, `autrix/${HOME}/gate`, `autrix/${HOME}/floor_1/bed-2/fan`])(
    "accepts %s",
    (t) => expect(schema.safeParse(t).success).toBe(true),
  );

  it.each([
    ["another home", "autrix/otherhome/living/ceiling"],
    ["prefix spoof", `autrix/${HOME}x/living/ceiling`],
    ["single-level wildcard", `autrix/${HOME}/+/ceiling`],
    ["multi-level wildcard", `autrix/${HOME}/#`],
    ["empty level", `autrix/${HOME}//ceiling`],
    ["uppercase", `autrix/${HOME}/Living/ceiling`],
    ["too deep", `autrix/${HOME}/a/b/c/d`],
    ["reserved suffix", `autrix/${HOME}/living/ceiling/set`],
    ["no root", `${HOME}/living/ceiling`],
    ["system topic", `$SYS/brokers`],
  ])("rejects %s", (_label, t) => {
    expect(schema.safeParse(t).success).toBe(false);
  });

  it("refuses a home id containing wildcards or slashes", () => {
    expect(() => topicPrefixFor("a/b")).toThrow();
    expect(() => topicPrefixFor("#")).toThrow();
  });
});

describe("helpers", () => {
  it("builds a namespaced topic from display names", () => {
    expect(buildDeviceTopic(HOME, toTopicSegment("Living Room #2"), toTopicSegment("Cove Light"))).toBe(
      `autrix/${HOME}/living-room-2/cove-light`,
    );
  });

  it("device provisioning rejects topics from another project", () => {
    const schema = deviceProvisionSchema({ id: "p1", iotHomeId: HOME });
    const base = { projectId: "p1", name: "Light", type: "LIGHT" as const };
    expect(schema.safeParse({ ...base, mqttTopic: `autrix/${HOME}/hall/light` }).success).toBe(true);
    expect(schema.safeParse({ ...base, mqttTopic: "autrix/intruder/hall/light" }).success).toBe(false);
    expect(schema.safeParse({ ...base, projectId: "p2", mqttTopic: `autrix/${HOME}/hall/light` }).success).toBe(false);
  });
});
