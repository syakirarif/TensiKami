import { WebPushError } from "web-push";
import { beforeAll, describe, expect, test, vi } from "vitest";
import { reminderPayload, sendPush } from "@/lib/push";

const PROFILE = "6f1c2b8e-1d2a-4c3b-9e8f-0a1b2c3d4e5f";
const SUB = {
  endpoint: "https://push.example/abc",
  p256dh: "key",
  auth: "secret",
};

beforeAll(() => {
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "public-test";
  process.env.VAPID_PRIVATE_KEY = "private-test";
  process.env.VAPID_SUBJECT = "mailto:owner@example.com";
});

describe("reminderPayload", () => {
  test("with a profile: label · nickname, Catat for that profile", () => {
    expect(
      reminderPayload("Tensi pagi", { id: PROFILE, nickname: "Bapak" }),
    ).toEqual({
      title: "Waktunya cek tensi",
      body: "Tensi pagi · Bapak",
      url: `/catat?p=${PROFILE}`,
    });
  });

  test("without a profile: the label alone, plain Catat", () => {
    expect(reminderPayload("Tensi pagi", null)).toEqual({
      title: "Waktunya cek tensi",
      body: "Tensi pagi",
      url: "/catat",
    });
  });
});

describe("sendPush", () => {
  const payload = reminderPayload("Tensi pagi", null);

  test("sends with VAPID details per call, TTL 600 and high urgency", async () => {
    const send = vi.fn().mockResolvedValue({ statusCode: 201 });
    expect(await sendPush(SUB, payload, send)).toBe("sent");
    expect(send).toHaveBeenCalledWith(
      { endpoint: SUB.endpoint, keys: { p256dh: "key", auth: "secret" } },
      JSON.stringify(payload),
      {
        vapidDetails: {
          subject: "mailto:owner@example.com",
          publicKey: "public-test",
          privateKey: "private-test",
        },
        TTL: 600,
        urgency: "high",
        timeout: 5000,
      },
    );
  });

  test.each([404, 410])(
    "HTTP %i means the subscription is gone",
    async (status) => {
      const send = vi
        .fn()
        .mockRejectedValue(
          new WebPushError("gone", status, {}, "", SUB.endpoint),
        );
      expect(await sendPush(SUB, payload, send)).toBe("gone");
    },
  );

  test("other errors are failed, logged with the status code only", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const send = vi
      .fn()
      .mockRejectedValue(
        new WebPushError("boom", 500, {}, "secret body", SUB.endpoint),
      );
    expect(await sendPush(SUB, payload, send)).toBe("failed");
    expect(log).toHaveBeenCalledWith({ event: "push_failed", status: 500 });
    log.mockRestore();
  });
});
