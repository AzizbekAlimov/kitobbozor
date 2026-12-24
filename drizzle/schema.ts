import {
  boolean,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing the platform OAuth session flow.
 * The platform identity is keyed by openId; accountRole is the Booklane RBAC role.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  teamRole: varchar("teamRole", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  accountRole: varchar("accountRole", { length: 16 }).default("BUYER").notNull(),
  avatarUrl: text("avatarUrl"),
  phone: varchar("phone", { length: 32 }),
  phoneVerified: boolean("phoneVerified").default(false).notNull(),
  avatarDisplayName: varchar("avatarDisplayName", { length: 80 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const connectedAccounts = mysqlTable(
  "connected_accounts",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    provider: varchar("provider", { length: 32 }).notNull(),
    providerOpenId: varchar("providerOpenId", { length: 128 }).notNull(),
    email: varchar("email", { length: 320 }),
    linkedAt: timestamp("linkedAt").defaultNow().notNull(),
  },
  table => ({
    providerIdentityUnique: uniqueIndex("connected_accounts_provider_identity_unique").on(
      table.provider,
      table.providerOpenId,
    ),
    userIndex: index("connected_accounts_user_index").on(table.userId),
  }),
);

export const userAddresses = mysqlTable(
  "user_addresses",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    label: varchar("label", { length: 64 }).notNull().default("Home"),
    region: varchar("region", { length: 80 }).notNull(),
    city: varchar("city", { length: 100 }).notNull(),
    street: varchar("street", { length: 180 }).notNull(),
    building: varchar("building", { length: 80 }).notNull(),
    postalCode: varchar("postalCode", { length: 20 }),
    isDefault: boolean("isDefault").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    userIndex: index("user_addresses_user_index").on(table.userId),
  }),
);

export const orders = mysqlTable(
  "orders",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    orderNumber: varchar("orderNumber", { length: 40 }).notNull().unique(),
    status: varchar("status", { length: 32 }).notNull().default("RECEIVED"),
    paymentStatus: varchar("paymentStatus", { length: 32 }).notNull().default("PENDING"),
    totalAmount: int("totalAmount").notNull(),
    currency: varchar("currency", { length: 8 }).notNull().default("UZS"),
    region: varchar("region", { length: 80 }).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    userIndex: index("orders_user_index").on(table.userId),
  }),
);

export const orderEvents = mysqlTable(
  "order_events",
  {
    id: int("id").autoincrement().primaryKey(),
    orderId: int("orderId").notNull(),
    status: varchar("status", { length: 32 }).notNull(),
    label: varchar("label", { length: 100 }).notNull(),
    note: text("note"),
    occurredAt: timestamp("occurredAt").defaultNow().notNull(),
  },
  table => ({
    orderIndex: index("order_events_order_index").on(table.orderId),
  }),
);

export const notificationLogs = mysqlTable(
  "notification_logs",
  {
    id: int("id").autoincrement().primaryKey(),
    orderId: int("orderId").notNull(),
    provider: varchar("provider", { length: 32 }).notNull(),
    status: varchar("status", { length: 20 }).notNull(),
    recipientMasked: varchar("recipientMasked", { length: 32 }),
    attempts: int("attempts").notNull().default(1),
    providerMessageId: varchar("providerMessageId", { length: 128 }),
    errorCode: varchar("errorCode", { length: 64 }),
    errorMessage: text("errorMessage"),
    httpStatus: int("httpStatus"),
    sentAt: timestamp("sentAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    orderIndex: index("notification_logs_order_index").on(table.orderId),
    providerStatusIndex: index("notification_logs_provider_status_index").on(table.provider, table.status),
    createdAtIndex: index("notification_logs_created_at_index").on(table.createdAt),
  }),
);

export const wishlistItems = mysqlTable(
  "wishlist_items",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    bookTitle: varchar("bookTitle", { length: 180 }).notNull(),
    author: varchar("author", { length: 140 }).notNull(),
    coverUrl: text("coverUrl"),
    priceAmount: int("priceAmount"),
    currency: varchar("currency", { length: 8 }).default("UZS").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    userIndex: index("wishlist_items_user_index").on(table.userId),
  }),
);

export const reviews = mysqlTable(
  "reviews",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    bookTitle: varchar("bookTitle", { length: 180 }).notNull(),
    rating: int("rating").notNull(),
    body: text("body"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    userIndex: index("reviews_user_index").on(table.userId),
  }),
);

export const libraryAvatars = mysqlTable("library_avatars", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  displayName: varchar("displayName", { length: 80 }).notNull(),
  skinTone: varchar("skinTone", { length: 32 }).notNull().default("warm"),
  hairColor: varchar("hairColor", { length: 32 }).notNull().default("brown"),
  outfitColor: varchar("outfitColor", { length: 32 }).notNull().default("sage"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type ConnectedAccount = typeof connectedAccounts.$inferSelect;
export type UserAddress = typeof userAddresses.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderEvent = typeof orderEvents.$inferSelect;
export type NotificationLog = typeof notificationLogs.$inferSelect;
export type InsertNotificationLog = typeof notificationLogs.$inferInsert;
export type WishlistItem = typeof wishlistItems.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type LibraryAvatar = typeof libraryAvatars.$inferSelect;
