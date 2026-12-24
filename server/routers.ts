import { COOKIE_NAME } from "@shared/const";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import * as db from "./db";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { creatorAdminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";

const addressInput = z.object({
  label: z.string().trim().min(1).max(64),
  region: z.string().trim().min(1).max(80),
  city: z.string().trim().min(1).max(100),
  street: z.string().trim().min(1).max(180),
  building: z.string().trim().min(1).max(80),
  postalCode: z.string().trim().max(20).optional(),
  isDefault: z.boolean().default(false),
});

const profileUpdateInput = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(32).optional(),
  avatarUrl: z.string().trim().url().or(z.literal("")).optional(),
});

const listingWriteInput = z.object({
  title: z.string().trim().min(1).max(220),
  author: z.string().trim().min(1).max(180),
  edition: z.string().trim().max(120).nullable().optional(),
  condition: z.enum(["NEW", "LIKE_NEW", "USED"]),
  description: z.string().trim().max(5000).nullable().optional(),
  priceAmount: z.number().int().nonnegative().max(2_000_000_000),
  currency: z.enum(["UZS", "USD"]),
  locationId: z.number().int().positive(),
  sellerName: z.string().trim().min(2).max(160),
  sellerPhone: z.string().trim().regex(/^\+998\s?\d{2}\s?\d{3}\s?\d{2}\s?\d{2}$/),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  profile: router({
    get: protectedProcedure.query(({ ctx }) => db.getProfileData(ctx.user.openId)),
    updatePersonalInfo: protectedProcedure
      .input(profileUpdateInput)
      .mutation(({ ctx, input }) => db.updateUserProfile(ctx.user.openId, {
        name: input.name,
        phone: input.phone || null,
        avatarUrl: input.avatarUrl || null,
      })),
    addAddress: protectedProcedure
      .input(addressInput)
      .mutation(({ ctx, input }) => db.addAddress(ctx.user.openId, input)),
    updateAddress: protectedProcedure
      .input(z.object({ id: z.number().int().positive(), address: addressInput }))
      .mutation(({ ctx, input }) => db.updateAddress(ctx.user.openId, input.id, input.address)),
    setDefaultAddress: protectedProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(({ ctx, input }) => db.setDefaultAddress(ctx.user.openId, input.id)),
    deleteAddress: protectedProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(({ ctx, input }) => db.deleteAddress(ctx.user.openId, input.id)),
    saveAvatar: protectedProcedure
      .input(z.object({
        displayName: z.string().trim().min(2).max(80),
        skinTone: z.string().trim().min(1).max(32),
        hairColor: z.string().trim().min(1).max(32),
        outfitColor: z.string().trim().min(1).max(32),
      }))
      .mutation(({ ctx, input }) => db.saveLibraryAvatar(ctx.user.openId, input)),
    unlinkGoogle: protectedProcedure.mutation(async ({ ctx }) => {
      try {
        await db.unlinkConnectedAccount(ctx.user.openId, "google");
        return { success: true } as const;
      } catch (error) {
        if (error instanceof Error && error.message === "PRIMARY_ACCOUNT") {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Your Google identity is the only sign-in method on this account." });
        }
        throw error;
      }
    }),
  }),
  orders: router({
    createTest: protectedProcedure
      .input(z.object({
        region: z.string().trim().min(1).max(80),
        totalAmount: z.number().int().positive(),
        paymentMethod: z.enum(["payme", "click", "uzumpay"]),
        phone: z.string().regex(/^\+998 \d{2} \d{3} \d{2} \d{2}$/),
      }))
      .mutation(({ ctx, input }) => db.createTestOrder(ctx.user.openId, input)),
    cancelTest: protectedProcedure
      .input(z.object({ orderId: z.number().int().positive() }))
      .mutation(({ ctx, input }) => db.cancelTestOrder(ctx.user.openId, input.orderId)),
  }),
  marketplace: router({
    locations: publicProcedure
      .input(z.object({ region: z.string().trim().max(100).optional() }).optional())
      .query(({ input }) => db.listMarketplaceLocations(input?.region)),
    listing: router({
      public: publicProcedure
        .input(z.object({ id: z.number().int().positive() }))
        .query(({ input }) => db.getPublicListing(input.id)),
    }),
    seller: router({
      mine: protectedProcedure
        .input(z.object({ status: z.enum(["DRAFT", "PENDING_REVIEW", "ACTIVE", "SOLD", "ARCHIVED", "REJECTED"]).optional() }).optional())
        .query(({ ctx, input }) => db.listSellerListings(ctx.user.openId, input?.status)),
      createDraft: protectedProcedure
        .input(listingWriteInput)
        .mutation(({ ctx, input }) => db.createListingDraft(ctx.user.openId, input)),
      update: protectedProcedure
        .input(z.object({ id: z.number().int().positive(), input: listingWriteInput.partial() }))
        .mutation(({ ctx, input }) => db.updateSellerListing(ctx.user.openId, input.id, input.input)),
      submit: protectedProcedure
        .input(z.object({ id: z.number().int().positive() }))
        .mutation(({ ctx, input }) => db.submitListingForModeration(ctx.user.openId, input.id)),
      markSold: protectedProcedure
        .input(z.object({ id: z.number().int().positive() }))
        .mutation(({ ctx, input }) => db.transitionSellerListing(ctx.user.openId, input.id, "SOLD")),
      archive: protectedProcedure
        .input(z.object({ id: z.number().int().positive() }))
        .mutation(({ ctx, input }) => db.transitionSellerListing(ctx.user.openId, input.id, "ARCHIVED")),
      remove: protectedProcedure
        .input(z.object({ id: z.number().int().positive() }))
        .mutation(({ ctx, input }) => db.softDeleteSellerListing(ctx.user.openId, input.id)),
    }),
  }),
  admin: router({
    me: creatorAdminProcedure.query(({ ctx }) => ({
      isAdmin: true as const,
      role: ctx.user!.accountRole || (ctx.user!.role === "admin" ? "ADMIN" : "BUYER"),
    })),
    overview: creatorAdminProcedure.query(() => db.getAdminOverview()),
    notifications: router({
      list: creatorAdminProcedure
        .input(z.object({
          provider: z.enum(["all", "eskiz", "telegram"]).default("all"),
          status: z.enum(["all", "PENDING", "SENT", "FAILED", "SKIPPED"]).default("all"),
          limit: z.number().int().min(1).max(500).default(100),
        }).default({ provider: "all", status: "all", limit: 100 }))
        .query(async ({ ctx, input }) => {
          const logs = await db.listNotificationLogs(input.limit);
          return logs.filter(log => (input.provider === "all" || log.provider === input.provider) && (input.status === "all" || log.status === input.status));
        }),
    }),
  }),
});

export type AppRouter = typeof appRouter;
