CREATE TABLE `conversations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`listingId` int NOT NULL,
	`buyerId` int NOT NULL,
	`sellerId` int NOT NULL,
	`lastMessageAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `conversations_id` PRIMARY KEY(`id`),
	CONSTRAINT `conversations_listing_participant_unique` UNIQUE(`listingId`,`buyerId`,`sellerId`)
);
--> statement-breakpoint
CREATE TABLE `listing_images` (
	`id` int AUTO_INCREMENT NOT NULL,
	`listingId` int NOT NULL,
	`storageKey` varchar(500) NOT NULL,
	`publicUrl` text NOT NULL,
	`mimeType` varchar(80) NOT NULL,
	`sizeBytes` int NOT NULL,
	`sortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `listing_images_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `listing_reports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`listingId` int NOT NULL,
	`reporterId` int NOT NULL,
	`reason` varchar(64) NOT NULL,
	`details` text,
	`status` enum('OPEN','REVIEWED','DISMISSED') NOT NULL DEFAULT 'OPEN',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `listing_reports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `listings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sellerId` int NOT NULL,
	`title` varchar(220) NOT NULL,
	`author` varchar(180) NOT NULL,
	`edition` varchar(120),
	`condition` enum('NEW','LIKE_NEW','USED') NOT NULL,
	`description` text,
	`priceAmount` int NOT NULL DEFAULT 0,
	`currency` enum('UZS','USD') NOT NULL DEFAULT 'UZS',
	`locationId` int NOT NULL,
	`sellerName` varchar(160) NOT NULL,
	`sellerPhone` varchar(32) NOT NULL,
	`phoneVerified` boolean NOT NULL DEFAULT false,
	`status` enum('DRAFT','PENDING_REVIEW','ACTIVE','SOLD','ARCHIVED','REJECTED') NOT NULL DEFAULT 'DRAFT',
	`moderationNote` text,
	`viewCount` int NOT NULL DEFAULT 0,
	`inquiryCount` int NOT NULL DEFAULT 0,
	`deletedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `listings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `locations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`region` varchar(100) NOT NULL,
	`city` varchar(120) NOT NULL,
	`slug` varchar(160) NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	CONSTRAINT `locations_id` PRIMARY KEY(`id`),
	CONSTRAINT `locations_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `messages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`conversationId` int NOT NULL,
	`senderId` int NOT NULL,
	`body` text NOT NULL,
	`attachmentKey` varchar(500),
	`attachmentMimeType` varchar(80),
	`readAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `phone_verifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`phone` varchar(32) NOT NULL,
	`codeHash` varchar(128) NOT NULL,
	`attempts` int NOT NULL DEFAULT 0,
	`expiresAt` timestamp NOT NULL,
	`verifiedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `phone_verifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `user_blocks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`blockerId` int NOT NULL,
	`blockedId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `user_blocks_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_blocks_pair_unique` UNIQUE(`blockerId`,`blockedId`)
);
--> statement-breakpoint
CREATE TABLE `user_notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`type` varchar(40) NOT NULL,
	`title` varchar(180) NOT NULL,
	`body` text NOT NULL,
	`listingId` int,
	`conversationId` int,
	`readAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `user_notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `conversations_participant_index` ON `conversations` (`buyerId`,`sellerId`,`updatedAt`);--> statement-breakpoint
CREATE INDEX `listing_images_listing_order_index` ON `listing_images` (`listingId`,`sortOrder`);--> statement-breakpoint
CREATE INDEX `listing_reports_listing_status_index` ON `listing_reports` (`listingId`,`status`);--> statement-breakpoint
CREATE INDEX `listing_reports_reporter_index` ON `listing_reports` (`reporterId`);--> statement-breakpoint
CREATE INDEX `listings_seller_status_index` ON `listings` (`sellerId`,`status`);--> statement-breakpoint
CREATE INDEX `listings_search_index` ON `listings` (`locationId`,`condition`,`status`,`priceAmount`);--> statement-breakpoint
CREATE INDEX `listings_active_updated_index` ON `listings` (`status`,`updatedAt`);--> statement-breakpoint
CREATE INDEX `locations_region_city_index` ON `locations` (`region`,`city`);--> statement-breakpoint
CREATE INDEX `messages_conversation_created_index` ON `messages` (`conversationId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `messages_sender_index` ON `messages` (`senderId`);--> statement-breakpoint
CREATE INDEX `phone_verifications_user_phone_index` ON `phone_verifications` (`userId`,`phone`,`createdAt`);--> statement-breakpoint
CREATE INDEX `user_notifications_user_read_index` ON `user_notifications` (`userId`,`readAt`,`createdAt`);