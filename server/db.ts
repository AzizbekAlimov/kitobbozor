import { and, count, desc, eq, isNull, sum } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import {
  connectedAccounts,
  InsertUser,
  libraryAvatars,
  listings,
  locations,
  listingImages,
  notificationLogs,
  orderEvents,
  orders,
  reviews,
  userAddresses,
  users,
  wishlistItems,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

const IDLE_TIMEOUT_MS = 240_000;
const CONNECTION_LOST_CODES = new Set(["PROTOCOL_CONNECTION_LOST", "ECONNRESET", "EPIPE"]);

function isConnectionLost(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && CONNECTION_LOST_CODES.has(code);
}

function isReadStatement(query: unknown): boolean {
  const sql = typeof query === "string" ? query : (query as { sql?: unknown } | null)?.sql;
  return typeof sql === "string" && /^\s*(select|show)\b/i.test(sql);
}

function createDb(uri: string) {
  const pool = mysql.createPool({
    uri,
    connectionLimit: 10,
    maxIdle: 5,
    idleTimeout: IDLE_TIMEOUT_MS,
  });

  for (const method of ["query", "execute"] as const) {
    const run = pool[method].bind(pool) as (...args: unknown[]) => Promise<unknown>;
    const runWithRetry = async (...args: unknown[]) => {
      try {
        return await run(...args);
      } catch (error) {
        if (!isReadStatement(args[0]) || !isConnectionLost(error)) throw error;
        return run(...args);
      }
    };
    Object.assign(pool, { [method]: runWithRetry });
  }

  return drizzle(pool);
}

let _db: ReturnType<typeof createDb> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = createDb(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

function getAffectedRows(result: unknown): number {
  const header = Array.isArray(result) ? result[0] : result;
  const affectedRows = (header as { affectedRows?: unknown } | null)?.affectedRows;
  return typeof affectedRows === "number" ? affectedRows : 0;
}

function getInsertId(result: unknown): number {
  const header = Array.isArray(result) ? result[0] : result;
  const insertId = (header as { insertId?: unknown } | null)?.insertId;
  const normalized = typeof insertId === "bigint" ? Number(insertId) : Number(insertId);
  return Number.isSafeInteger(normalized) ? normalized : 0;
}

function isDuplicateEntryError(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; depth < 4 && current && typeof current === "object"; depth++) {
    const candidate = current as { code?: unknown; errno?: unknown; cause?: unknown };
    if (candidate.code === "ER_DUP_ENTRY" || candidate.errno === 1062) return true;
    current = candidate.cause;
  }
  return false;
}

function safeDbErrorCode(error: unknown): string {
  let current: unknown = error;
  for (let depth = 0; depth < 4 && current && typeof current === "object"; depth++) {
    const candidate = current as { code?: unknown; errno?: unknown; cause?: unknown };
    if (typeof candidate.code === "string" && /^[A-Z0-9_]{1,40}$/.test(candidate.code)) return candidate.code;
    if (typeof candidate.errno === "number" && Number.isInteger(candidate.errno)) return `ERRNO_${candidate.errno}`;
    current = candidate.cause;
  }
  return "UNKNOWN";
}

function buildUserWrite(user: InsertUser): { values: InsertUser; updateSet: Record<string, unknown> } {
  if (!user.openId) throw new Error("User openId is required for upsert");

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod", "teamRole", "avatarUrl", "avatarDisplayName"] as const;
  type TextField = (typeof textFields)[number];

  const assignNullable = (field: TextField) => {
    const value = user[field];
    if (value === undefined) return;
    const normalized = value ?? null;
    values[field] = normalized;
    updateSet[field] = normalized;
  };
  textFields.forEach(assignNullable);

  if (user.phone !== undefined) {
    values.phone = user.phone ?? null;
    updateSet.phone = user.phone ?? null;
  }
  if (user.phoneVerified !== undefined) {
    values.phoneVerified = user.phoneVerified;
    updateSet.phoneVerified = user.phoneVerified;
  }
  if (user.accountRole !== undefined) {
    values.accountRole = user.accountRole;
    updateSet.accountRole = user.accountRole;
  }
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
    values.accountRole = "ADMIN";
    updateSet.accountRole = "ADMIN";
  }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  return { values, updateSet };
}

export async function upsertUser(user: InsertUser): Promise<void> {
  const { values, updateSet } = buildUserWrite(user);
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  try {
    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) {
    console.error(`[Database] Failed to upsert user (${safeDbErrorCode(error)})`);
    throw error;
  }
}

export async function createUserIfAbsent(user: InsertUser): Promise<{ inserted: boolean }> {
  const { values } = buildUserWrite(user);
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  try {
    await db.insert(users).values(values);
    return { inserted: true };
  } catch (error) {
    if (isDuplicateEntryError(error)) return { inserted: false };
    console.error(`[Database] Failed to create user (${safeDbErrorCode(error)})`);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateUserTeamRole(
  openId: string,
  expectedRole: string | null,
  teamRole: string | null,
  lastSignedIn: Date,
): Promise<{ updated: boolean }> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const result = await db.update(users).set({ teamRole, lastSignedIn }).where(and(
    eq(users.openId, openId),
    expectedRole === null ? isNull(users.teamRole) : eq(users.teamRole, expectedRole),
  ));
  return { updated: getAffectedRows(result) === 1 };
}

export async function updateUserProfile(
  openId: string,
  input: { name: string; phone?: string | null; avatarUrl?: string | null },
) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.update(users).set({
    name: input.name,
    phone: input.phone ?? null,
    avatarUrl: input.avatarUrl ?? null,
  }).where(eq(users.openId, openId));
  return getUserByOpenId(openId);
}

export async function getUserByConnectedAccount(provider: string, providerOpenId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select({ user: users, account: connectedAccounts })
    .from(connectedAccounts)
    .innerJoin(users, eq(users.id, connectedAccounts.userId))
    .where(and(eq(connectedAccounts.provider, provider), eq(connectedAccounts.providerOpenId, providerOpenId)))
    .limit(1);
  return result[0]?.user;
}

export async function linkConnectedAccount(
  ownerOpenId: string,
  provider: string,
  providerOpenId: string,
  email?: string | null,
) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const owner = await getUserByOpenId(ownerOpenId);
  if (!owner) throw new Error("USER_NOT_FOUND");
  const existing = await db.select().from(connectedAccounts).where(and(
    eq(connectedAccounts.provider, provider),
    eq(connectedAccounts.providerOpenId, providerOpenId),
  )).limit(1);
  if (existing[0] && existing[0].userId !== owner.id) throw new Error("ACCOUNT_ALREADY_LINKED");
  if (existing[0]) {
    await db.update(connectedAccounts).set({ email: email ?? null }).where(eq(connectedAccounts.id, existing[0].id));
    return existing[0];
  }
  const inserted = await db.insert(connectedAccounts).values({
    userId: owner.id,
    provider,
    providerOpenId,
    email: email ?? null,
  });
  const insertedId = (inserted as { insertId?: number }).insertId;
  return insertedId ? (await db.select().from(connectedAccounts).where(eq(connectedAccounts.id, insertedId)).limit(1))[0] : undefined;
}

export async function getConnectedAccounts(openId: string) {
  const db = await getDb();
  if (!db) return [];
  const user = await getUserByOpenId(openId);
  if (!user) return [];
  return db.select().from(connectedAccounts).where(eq(connectedAccounts.userId, user.id)).orderBy(desc(connectedAccounts.linkedAt));
}

export async function unlinkConnectedAccount(openId: string, provider: string) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const user = await getUserByOpenId(openId);
  if (!user) throw new Error("USER_NOT_FOUND");
  const accounts = await getConnectedAccounts(openId);
  if (accounts.length <= 1 && user.loginMethod === provider) throw new Error("PRIMARY_ACCOUNT");
  await db.delete(connectedAccounts).where(and(eq(connectedAccounts.userId, user.id), eq(connectedAccounts.provider, provider)));
}

export type AddressInput = {
  label: string;
  region: string;
  city: string;
  street: string;
  building: string;
  postalCode?: string | null;
  isDefault?: boolean;
};

export async function listAddresses(openId: string) {
  const db = await getDb();
  if (!db) return [];
  const user = await getUserByOpenId(openId);
  if (!user) return [];
  return db.select().from(userAddresses).where(eq(userAddresses.userId, user.id)).orderBy(desc(userAddresses.isDefault), desc(userAddresses.updatedAt));
}

export async function addAddress(openId: string, input: AddressInput) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const user = await getUserByOpenId(openId);
  if (!user) throw new Error("USER_NOT_FOUND");
  if (input.isDefault) await db.update(userAddresses).set({ isDefault: false }).where(eq(userAddresses.userId, user.id));
  await db.insert(userAddresses).values({ ...input, userId: user.id, postalCode: input.postalCode ?? null, isDefault: input.isDefault ?? false });
  return listAddresses(openId);
}

export async function updateAddress(openId: string, id: number, input: AddressInput) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const user = await getUserByOpenId(openId);
  if (!user) throw new Error("USER_NOT_FOUND");
  if (input.isDefault) await db.update(userAddresses).set({ isDefault: false }).where(eq(userAddresses.userId, user.id));
  await db.update(userAddresses).set({ ...input, postalCode: input.postalCode ?? null, isDefault: input.isDefault ?? false }).where(and(eq(userAddresses.id, id), eq(userAddresses.userId, user.id)));
  return listAddresses(openId);
}

export async function setDefaultAddress(openId: string, id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const user = await getUserByOpenId(openId);
  if (!user) throw new Error("USER_NOT_FOUND");
  await db.update(userAddresses).set({ isDefault: false }).where(eq(userAddresses.userId, user.id));
  await db.update(userAddresses).set({ isDefault: true }).where(and(eq(userAddresses.id, id), eq(userAddresses.userId, user.id)));
  return listAddresses(openId);
}

export async function deleteAddress(openId: string, id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const user = await getUserByOpenId(openId);
  if (!user) throw new Error("USER_NOT_FOUND");
  await db.delete(userAddresses).where(and(eq(userAddresses.id, id), eq(userAddresses.userId, user.id)));
  return listAddresses(openId);
}

export async function saveLibraryAvatar(openId: string, input: { displayName: string; skinTone: string; hairColor: string; outfitColor: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const user = await getUserByOpenId(openId);
  if (!user) throw new Error("USER_NOT_FOUND");
  await db.insert(libraryAvatars).values({ userId: user.id, ...input }).onDuplicateKeyUpdate({ set: input });
  await db.update(users).set({ avatarDisplayName: input.displayName }).where(eq(users.id, user.id));
  return db.select().from(libraryAvatars).where(eq(libraryAvatars.userId, user.id)).limit(1).then(rows => rows[0]);
}

export async function createTestOrder(
  openId: string,
  input: { region: string; totalAmount: number; paymentMethod: string; phone: string },
) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const user = await getUserByOpenId(openId);
  if (!user) throw new Error("USER_NOT_FOUND");

  const orderNumber = `BL-${new Date().getFullYear()}-${Date.now().toString().slice(-8)}`;
  const inserted = await db.insert(orders).values({
    userId: user.id,
    orderNumber,
    status: "RECEIVED",
    paymentStatus: "TEST_PAID",
    totalAmount: input.totalAmount,
    currency: "UZS",
    region: input.region,
  });
  const orderId = getInsertId(inserted);
  if (!Number.isInteger(orderId) || orderId <= 0) throw new Error("ORDER_CREATE_FAILED");
  await db.insert(orderEvents).values({
    orderId,
    status: "RECEIVED",
    label: "Order placed",
    note: `Sandbox payment confirmed via ${input.paymentMethod}. No real charge was made.`,
  });
  void import("./notifications").then(({ notifyOrderCreated }) => notifyOrderCreated({
    orderId,
    orderNumber,
    phone: input.phone,
    region: input.region,
    totalAmount: input.totalAmount,
    currency: "UZS",
    paymentMethod: input.paymentMethod,
  }));
  return db.select().from(orders).where(eq(orders.id, orderId)).limit(1).then(rows => rows[0]);
}

export async function cancelTestOrder(openId: string, orderId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const user = await getUserByOpenId(openId);
  if (!user) throw new Error("USER_NOT_FOUND");
  const order = await db.select().from(orders).where(and(eq(orders.id, orderId), eq(orders.userId, user.id))).limit(1).then(rows => rows[0]);
  if (!order) throw new Error("ORDER_NOT_FOUND");
  if (order.status === "CANCELLED") return order;
  if (order.status !== "RECEIVED") throw new Error("ORDER_CANNOT_BE_CANCELLED");
  await db.update(orders).set({ status: "CANCELLED", paymentStatus: "TEST_CANCELLED" }).where(and(eq(orders.id, orderId), eq(orders.userId, user.id)));
  await db.insert(orderEvents).values({ orderId, status: "CANCELLED", label: "Order cancelled", note: "Sandbox order cancelled by the customer. No real payment was charged." });
  return db.select().from(orders).where(eq(orders.id, orderId)).limit(1).then(rows => rows[0]);
}

export async function createNotificationLog(input: {
  orderId: number;
  provider: string;
  status: string;
  recipientMasked?: string | null;
  attempts?: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const inserted = await db.insert(notificationLogs).values({
    orderId: input.orderId,
    provider: input.provider,
    status: input.status,
    recipientMasked: input.recipientMasked ?? null,
    attempts: input.attempts ?? 1,
  });
  const id = getInsertId(inserted);
  return db.select().from(notificationLogs).where(eq(notificationLogs.id, id)).limit(1).then(rows => rows[0]);
}

export async function markNotificationSent(id: number, providerMessageId?: string | null) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.update(notificationLogs).set({
    status: "SENT",
    providerMessageId: providerMessageId ?? null,
    errorCode: null,
    errorMessage: null,
    httpStatus: null,
    sentAt: new Date(),
  }).where(eq(notificationLogs.id, id));
}

export async function markNotificationFailed(
  id: number,
  input: { errorCode?: string | null; errorMessage?: string | null; httpStatus?: number | null },
) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.update(notificationLogs).set({
    status: "FAILED",
    errorCode: input.errorCode ?? null,
    errorMessage: input.errorMessage ?? null,
    httpStatus: input.httpStatus ?? null,
  }).where(eq(notificationLogs.id, id));
}

export async function listNotificationLogs(limit = 100) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(notificationLogs).orderBy(desc(notificationLogs.createdAt)).limit(Math.min(Math.max(limit, 1), 500));
}

export async function getAdminOverview() {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const [[userCount], [orderCount], [notificationCount], [sandboxSales]] = await Promise.all([
    db.select({ value: count() }).from(users),
    db.select({ value: count() }).from(orders),
    db.select({ value: count() }).from(notificationLogs),
    db.select({ value: sum(orders.totalAmount) }).from(orders).where(eq(orders.paymentStatus, "TEST_PAID")),
  ]);
  return {
    users: Number(userCount?.value ?? 0),
    orders: Number(orderCount?.value ?? 0),
    notifications: Number(notificationCount?.value ?? 0),
    sandboxSales: Number(sandboxSales?.value ?? 0),
    currency: "UZS",
    paymentMode: "sandbox" as const,
  };
}

export async function getProfileData(openId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const user = await getUserByOpenId(openId);
  if (!user) throw new Error("USER_NOT_FOUND");
  const [accounts, addresses, wishlist, userReviews, avatar, userOrders] = await Promise.all([
    getConnectedAccounts(openId),
    listAddresses(openId),
    db.select().from(wishlistItems).where(eq(wishlistItems.userId, user.id)).orderBy(desc(wishlistItems.createdAt)),
    db.select().from(reviews).where(eq(reviews.userId, user.id)).orderBy(desc(reviews.createdAt)),
    db.select().from(libraryAvatars).where(eq(libraryAvatars.userId, user.id)).limit(1).then(rows => rows[0] ?? null),
    db.select().from(orders).where(eq(orders.userId, user.id)).orderBy(desc(orders.createdAt)),
  ]);
  const ordersWithEvents = await Promise.all(userOrders.map(async order => ({
    ...order,
    events: await db.select().from(orderEvents).where(eq(orderEvents.orderId, order.id)).orderBy(orderEvents.occurredAt),
  })));
  return { user, accounts, addresses, wishlist, reviews: userReviews, avatar, orders: ordersWithEvents };
}

export async function updateUserTeamRoleLegacy(
  openId: string,
  expectedRole: string | null,
  teamRole: string | null,
  lastSignedIn: Date,
) {
  return updateUserTeamRole(openId, expectedRole, teamRole, lastSignedIn);
}

export type ListingWriteInput = {
  title: string;
  author: string;
  edition?: string | null;
  condition: "NEW" | "LIKE_NEW" | "USED";
  description?: string | null;
  priceAmount: number;
  currency: "UZS" | "USD";
  locationId: number;
  sellerName: string;
  sellerPhone: string;
};

async function getSellerByOpenId(openId: string) {
  const user = await getUserByOpenId(openId);
  if (!user) throw new Error("USER_NOT_FOUND");
  if (user.accountRole !== "SELLER" && user.accountRole !== "ADMIN") throw new Error("SELLER_ROLE_REQUIRED");
  return user;
}

export async function listMarketplaceLocations(region?: string) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(locations).where(region ? eq(locations.region, region) : undefined).orderBy(locations.region, locations.city);
}

export async function listSellerListings(openId: string, status?: "DRAFT" | "PENDING_REVIEW" | "ACTIVE" | "SOLD" | "ARCHIVED" | "REJECTED") {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const seller = await getSellerByOpenId(openId);
  const filters = status ? and(eq(listings.sellerId, seller.id), eq(listings.status, status)) : eq(listings.sellerId, seller.id);
  const rows = await db.select().from(listings).where(filters).orderBy(desc(listings.updatedAt));
  return Promise.all(rows.map(async listing => ({
    ...listing,
    images: await db.select().from(listingImages).where(eq(listingImages.listingId, listing.id)).orderBy(listingImages.sortOrder),
  })));
}

export async function createListingDraft(openId: string, input: ListingWriteInput) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const seller = await getSellerByOpenId(openId);
  const inserted = await db.insert(listings).values({
    ...input,
    edition: input.edition ?? null,
    description: input.description ?? null,
    sellerId: seller.id,
    phoneVerified: seller.phoneVerified,
    status: "DRAFT",
  });
  const id = getInsertId(inserted);
  return db.select().from(listings).where(eq(listings.id, id)).limit(1).then(rows => rows[0]);
}

export async function updateSellerListing(openId: string, listingId: number, input: Partial<ListingWriteInput>) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const seller = await getSellerByOpenId(openId);
  const current = await db.select().from(listings).where(and(eq(listings.id, listingId), eq(listings.sellerId, seller.id))).limit(1).then(rows => rows[0]);
  if (!current || current.deletedAt) throw new Error("LISTING_NOT_FOUND");
  if (current.status === "SOLD") throw new Error("SOLD_LISTING_READ_ONLY");
  await db.update(listings).set(input).where(and(eq(listings.id, listingId), eq(listings.sellerId, seller.id)));
  return db.select().from(listings).where(eq(listings.id, listingId)).limit(1).then(rows => rows[0]);
}

export async function submitListingForModeration(openId: string, listingId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const seller = await getSellerByOpenId(openId);
  const listing = await db.select().from(listings).where(and(eq(listings.id, listingId), eq(listings.sellerId, seller.id))).limit(1).then(rows => rows[0]);
  if (!listing || listing.deletedAt) throw new Error("LISTING_NOT_FOUND");
  if (!seller.phoneVerified || !listing.phoneVerified) throw new Error("PHONE_VERIFICATION_REQUIRED");
  const images = await db.select({ id: listingImages.id }).from(listingImages).where(eq(listingImages.listingId, listingId)).limit(1);
  if (images.length === 0) throw new Error("LISTING_IMAGE_REQUIRED");
  await db.update(listings).set({ status: "PENDING_REVIEW", moderationNote: null }).where(and(eq(listings.id, listingId), eq(listings.sellerId, seller.id)));
  return db.select().from(listings).where(eq(listings.id, listingId)).limit(1).then(rows => rows[0]);
}

export async function transitionSellerListing(openId: string, listingId: number, status: "SOLD" | "ARCHIVED") {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const seller = await getSellerByOpenId(openId);
  const result = await db.update(listings).set({ status }).where(and(eq(listings.id, listingId), eq(listings.sellerId, seller.id), isNull(listings.deletedAt)));
  if (getAffectedRows(result) !== 1) throw new Error("LISTING_NOT_FOUND");
  return db.select().from(listings).where(eq(listings.id, listingId)).limit(1).then(rows => rows[0]);
}

export async function softDeleteSellerListing(openId: string, listingId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const seller = await getSellerByOpenId(openId);
  const result = await db.update(listings).set({ status: "ARCHIVED", deletedAt: new Date() }).where(and(eq(listings.id, listingId), eq(listings.sellerId, seller.id), isNull(listings.deletedAt)));
  if (getAffectedRows(result) !== 1) throw new Error("LISTING_NOT_FOUND");
  return { success: true as const };
}

export async function getPublicListing(listingId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const listing = await db.select().from(listings).where(and(eq(listings.id, listingId), eq(listings.status, "ACTIVE"), isNull(listings.deletedAt))).limit(1).then(rows => rows[0]);
  if (!listing) return undefined;
  await db.update(listings).set({ viewCount: listing.viewCount + 1 }).where(eq(listings.id, listingId));
  return {
    ...listing,
    images: await db.select().from(listingImages).where(eq(listingImages.listingId, listingId)).orderBy(listingImages.sortOrder),
    location: await db.select().from(locations).where(eq(locations.id, listing.locationId)).limit(1).then(rows => rows[0]),
  };
}
