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

export const locations = mysqlTable(
  "locations",
  {
    id: int("id").autoincrement().primaryKey(),
    region: varchar("region", { length: 100 }).notNull(),
    city: varchar("city", { length: 120 }).notNull(),
    slug: varchar("slug", { length: 160 }).notNull(),
    isActive: boolean("isActive").default(true).notNull(),
  },
  table => ({
    regionCityIndex: index("locations_region_city_index").on(table.region, table.city),
    slugUnique: uniqueIndex("locations_slug_unique").on(table.slug),
  }),
);

export const listings = mysqlTable(
  "listings",
  {
    id: int("id").autoincrement().primaryKey(),
    sellerId: int("sellerId").notNull(),
    title: varchar("title", { length: 220 }).notNull(),
    author: varchar("author", { length: 180 }).notNull(),
    edition: varchar("edition", { length: 120 }),
    condition: mysqlEnum("condition", ["NEW", "LIKE_NEW", "USED"]).notNull(),
    description: text("description"),
    priceAmount: int("priceAmount").notNull().default(0),
    currency: mysqlEnum("currency", ["UZS", "USD"]).notNull().default("UZS"),
    locationId: int("locationId").notNull(),
    sellerName: varchar("sellerName", { length: 160 }).notNull(),
    sellerPhone: varchar("sellerPhone", { length: 32 }).notNull(),
    phoneVerified: boolean("phoneVerified").default(false).notNull(),
    status: mysqlEnum("status", ["DRAFT", "PENDING_REVIEW", "ACTIVE", "SOLD", "ARCHIVED", "REJECTED"]).notNull().default("DRAFT"),
    moderationNote: text("moderationNote"),
    viewCount: int("viewCount").notNull().default(0),
    inquiryCount: int("inquiryCount").notNull().default(0),
    deletedAt: timestamp("deletedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    sellerStatusIndex: index("listings_seller_status_index").on(table.sellerId, table.status),
    searchIndex: index("listings_search_index").on(table.locationId, table.condition, table.status, table.priceAmount),
    activeUpdatedIndex: index("listings_active_updated_index").on(table.status, table.updatedAt),
  }),
);

export const listingImages = mysqlTable(
  "listing_images",
  {
    id: int("id").autoincrement().primaryKey(),
    listingId: int("listingId").notNull(),
    storageKey: varchar("storageKey", { length: 500 }).notNull(),
    publicUrl: text("publicUrl").notNull(),
    mimeType: varchar("mimeType", { length: 80 }).notNull(),
    sizeBytes: int("sizeBytes").notNull(),
    sortOrder: int("sortOrder").notNull().default(0),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    listingOrderIndex: index("listing_images_listing_order_index").on(table.listingId, table.sortOrder),
  }),
);

export const conversations = mysqlTable(
  "conversations",
  {
    id: int("id").autoincrement().primaryKey(),
    listingId: int("listingId").notNull(),
    buyerId: int("buyerId").notNull(),
    sellerId: int("sellerId").notNull(),
    lastMessageAt: timestamp("lastMessageAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    participantIndex: index("conversations_participant_index").on(table.buyerId, table.sellerId, table.updatedAt),
    listingParticipantUnique: uniqueIndex("conversations_listing_participant_unique").on(table.listingId, table.buyerId, table.sellerId),
  }),
);

export const messages = mysqlTable(
  "messages",
  {
    id: int("id").autoincrement().primaryKey(),
    conversationId: int("conversationId").notNull(),
    senderId: int("senderId").notNull(),
    body: text("body").notNull(),
    attachmentKey: varchar("attachmentKey", { length: 500 }),
    attachmentMimeType: varchar("attachmentMimeType", { length: 80 }),
    readAt: timestamp("readAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    conversationCreatedIndex: index("messages_conversation_created_index").on(table.conversationId, table.createdAt),
    senderIndex: index("messages_sender_index").on(table.senderId),
  }),
);

export const userNotifications = mysqlTable(
  "user_notifications",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    type: varchar("type", { length: 40 }).notNull(),
    title: varchar("title", { length: 180 }).notNull(),
    body: text("body").notNull(),
    listingId: int("listingId"),
    conversationId: int("conversationId"),
    readAt: timestamp("readAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    userReadIndex: index("user_notifications_user_read_index").on(table.userId, table.readAt, table.createdAt),
  }),
);

export const phoneVerifications = mysqlTable(
  "phone_verifications",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    phone: varchar("phone", { length: 32 }).notNull(),
    codeHash: varchar("codeHash", { length: 128 }).notNull(),
    attempts: int("attempts").notNull().default(0),
    expiresAt: timestamp("expiresAt").notNull(),
    verifiedAt: timestamp("verifiedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    userPhoneIndex: index("phone_verifications_user_phone_index").on(table.userId, table.phone, table.createdAt),
  }),
);

export const listingReports = mysqlTable(
  "listing_reports",
  {
    id: int("id").autoincrement().primaryKey(),
    listingId: int("listingId").notNull(),
    reporterId: int("reporterId").notNull(),
    reason: varchar("reason", { length: 64 }).notNull(),
    details: text("details"),
    status: mysqlEnum("status", ["OPEN", "REVIEWED", "DISMISSED"]).notNull().default("OPEN"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    listingStatusIndex: index("listing_reports_listing_status_index").on(table.listingId, table.status),
    reporterIndex: index("listing_reports_reporter_index").on(table.reporterId),
  }),
);

export const userBlocks = mysqlTable(
  "user_blocks",
  {
    id: int("id").autoincrement().primaryKey(),
    blockerId: int("blockerId").notNull(),
    blockedId: int("blockedId").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    pairUnique: uniqueIndex("user_blocks_pair_unique").on(table.blockerId, table.blockedId),
  }),
);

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
export type Location = typeof locations.$inferSelect;
export type Listing = typeof listings.$inferSelect;
export type InsertListing = typeof listings.$inferInsert;
export type ListingImage = typeof listingImages.$inferSelect;
export type Conversation = typeof conversations.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type UserNotification = typeof userNotifications.$inferSelect;
export type PhoneVerification = typeof phoneVerifications.$inferSelect;
export type ListingReport = typeof listingReports.$inferSelect;
export type UserBlock = typeof userBlocks.$inferSelect;
