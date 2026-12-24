import { beforeEach, describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

const { listNotificationLogs, getAdminOverview } = vi.hoisted(() => ({ listNotificationLogs: vi.fn(), getAdminOverview: vi.fn() }));

vi.mock("./db", () => ({
  listNotificationLogs,
  getAdminOverview,
}));

type User = NonNullable<TrpcContext["user"]>;

const logs = [
  { id: 1, orderId: 101, provider: "eskiz", status: "SENT", recipientMasked: "***1234", attempts: 1 },
  { id: 2, orderId: 102, provider: "telegram", status: "FAILED", recipientMasked: "Admin channel", attempts: 1 },
  { id: 3, orderId: 103, provider: "eskiz", status: "SKIPPED", recipientMasked: "***9876", attempts: 1 },
];

function makeContext(user: User | null): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    openId: "buyer-user",
    email: "admin@example.com",
    name: "Admin User",
    avatarUrl: null,
    avatarDisplayName: null,
    phone: null,
    phoneVerified: false,
    loginMethod: "manus",
    teamRole: null,
    role: "user",
    accountRole: "BUYER",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
    ...overrides,
  };
}

describe("admin.notifications.list", () => {
  beforeEach(() => {
    vi.stubEnv("OWNER_OPEN_ID", "owner-user");
    listNotificationLogs.mockReset();
    listNotificationLogs.mockResolvedValue(logs);
  });

  it("rejects unauthenticated callers", async () => {
    const caller = appRouter.createCaller(makeContext(null));

    await expect(caller.admin.notifications.list()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(listNotificationLogs).not.toHaveBeenCalled();
  });

  it("rejects authenticated non-admin callers", async () => {
    const caller = appRouter.createCaller(makeContext(makeUser()));

    await expect(caller.admin.notifications.list()).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(listNotificationLogs).not.toHaveBeenCalled();
  });

  it("rejects an ADMIN whose identity is not the configured creator", async () => {
    const caller = appRouter.createCaller(makeContext(makeUser({ accountRole: "ADMIN", role: "admin" })));

    await expect(caller.admin.notifications.list()).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(listNotificationLogs).not.toHaveBeenCalled();
  });

  it.each([
    ["accountRole", makeUser({ openId: "owner-user", accountRole: "ADMIN" })],
    ["legacy role", makeUser({ openId: "owner-user", role: "admin", accountRole: "ADMIN" })],
  ])("allows the configured creator authenticated through %s", async (_label, user) => {
    const caller = appRouter.createCaller(makeContext(user));

    const result = await caller.admin.notifications.list();

    expect(result).toEqual(logs);
    expect(listNotificationLogs).toHaveBeenCalledWith(100);
  });

  it("filters by provider and status after loading the bounded log set", async () => {
    const caller = appRouter.createCaller(makeContext(makeUser({ openId: "owner-user", accountRole: "ADMIN" })));

    const result = await caller.admin.notifications.list({ provider: "eskiz", status: "SENT", limit: 25 });

    expect(listNotificationLogs).toHaveBeenCalledWith(25);
    expect(result).toEqual([logs[0]]);
  });

  it("accepts provider-only and status-only filters", async () => {
    const caller = appRouter.createCaller(makeContext(makeUser({ openId: "owner-user", accountRole: "ADMIN" })));

    await expect(caller.admin.notifications.list({ provider: "telegram" })).resolves.toEqual([logs[1]]);
    await expect(caller.admin.notifications.list({ status: "SKIPPED" })).resolves.toEqual([logs[2]]);
  });

  it.each([
    ["provider", { provider: "smtp" }],
    ["status", { status: "DELIVERED" }],
  ])("rejects an invalid %s filter value", async (_label, input) => {
    const caller = appRouter.createCaller(makeContext(makeUser({ openId: "owner-user", accountRole: "ADMIN" })));

    await expect(caller.admin.notifications.list(input as never)).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(listNotificationLogs).not.toHaveBeenCalled();
  });

  it.each([0, 501, -1])("rejects an out-of-range limit: %s", async limit => {
    const caller = appRouter.createCaller(makeContext(makeUser({ openId: "owner-user", accountRole: "ADMIN" })));

    await expect(caller.admin.notifications.list({ limit })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(listNotificationLogs).not.toHaveBeenCalled();
  });
});
