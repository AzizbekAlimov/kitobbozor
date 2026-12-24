import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { createNotificationLog } from "./db";
import type { TrpcContext } from "./_core/context";

type User = NonNullable<TrpcContext["user"]>;
const integrationEnabled = process.env.MANUS_WEBDEV_TEST_ACTIVE === "1" || process.env.INTEGRATION_TEST === "1";
const describeIntegration = describe.skipIf(!integrationEnabled);
const orderIds = [910001, 910002, 910003];

function makeContext(user: User): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

function makeAdmin(): User {
  return {
    id: 1,
    openId: "integration-admin",
    email: "integration-admin@example.test",
    name: "Integration Admin",
    avatarUrl: null,
    avatarDisplayName: null,
    phone: null,
    phoneVerified: false,
    loginMethod: "manus",
    teamRole: null,
    role: "user",
    accountRole: "ADMIN",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
}

describeIntegration("admin.notifications.list integration", () => {
  beforeAll(async () => {
    await Promise.all([
      createNotificationLog({ orderId: orderIds[0], provider: "eskiz", status: "SENT", recipientMasked: "***1001" }),
      createNotificationLog({ orderId: orderIds[1], provider: "telegram", status: "FAILED", recipientMasked: "Admin channel" }),
      createNotificationLog({ orderId: orderIds[2], provider: "eskiz", status: "SKIPPED", recipientMasked: "***1003" }),
    ]);
  });

  afterAll(() => {
    // The isolated runner discards this database after the test process exits.
  });

  it("reads persisted notification logs through the admin endpoint", async () => {
    const caller = appRouter.createCaller(makeContext(makeAdmin()));

    const result = await caller.admin.notifications.list({ limit: 10 });

    expect(result).toHaveLength(3);
    expect(result.map(log => log.orderId)).toEqual(expect.arrayContaining(orderIds));
  });

  it("applies provider and status filters to real persisted rows", async () => {
    const caller = appRouter.createCaller(makeContext(makeAdmin()));

    const eskizSent = await caller.admin.notifications.list({ provider: "eskiz", status: "SENT", limit: 10 });
    const telegramFailed = await caller.admin.notifications.list({ provider: "telegram", status: "FAILED", limit: 10 });

    expect(eskizSent).toHaveLength(1);
    expect(eskizSent[0]).toMatchObject({ orderId: orderIds[0], provider: "eskiz", status: "SENT", recipientMasked: "***1001" });
    expect(telegramFailed).toHaveLength(1);
    expect(telegramFailed[0]).toMatchObject({ orderId: orderIds[1], provider: "telegram", status: "FAILED", recipientMasked: "Admin channel" });
  });
});
