CREATE TABLE `connected_accounts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`provider` varchar(32) NOT NULL,
	`providerOpenId` varchar(128) NOT NULL,
	`email` varchar(320),
	`linkedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `connected_accounts_id` PRIMARY KEY(`id`),
	CONSTRAINT `connected_accounts_provider_identity_unique` UNIQUE(`provider`,`providerOpenId`)
);
--> statement-breakpoint
CREATE TABLE `library_avatars` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`displayName` varchar(80) NOT NULL,
	`skinTone` varchar(32) NOT NULL DEFAULT 'warm',
	`hairColor` varchar(32) NOT NULL DEFAULT 'brown',
	`outfitColor` varchar(32) NOT NULL DEFAULT 'sage',
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `library_avatars_id` PRIMARY KEY(`id`),
	CONSTRAINT `library_avatars_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `order_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`orderId` int NOT NULL,
	`status` varchar(32) NOT NULL,
	`label` varchar(100) NOT NULL,
	`note` text,
	`occurredAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `order_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`orderNumber` varchar(40) NOT NULL,
	`status` varchar(32) NOT NULL DEFAULT 'RECEIVED',
	`paymentStatus` varchar(32) NOT NULL DEFAULT 'PENDING',
	`totalAmount` int NOT NULL,
	`currency` varchar(8) NOT NULL DEFAULT 'UZS',
	`region` varchar(80) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `orders_orderNumber_unique` UNIQUE(`orderNumber`)
);
--> statement-breakpoint
CREATE TABLE `reviews` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`bookTitle` varchar(180) NOT NULL,
	`rating` int NOT NULL,
	`body` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `reviews_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `user_addresses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`label` varchar(64) NOT NULL DEFAULT 'Home',
	`region` varchar(80) NOT NULL,
	`city` varchar(100) NOT NULL,
	`street` varchar(180) NOT NULL,
	`building` varchar(80) NOT NULL,
	`postalCode` varchar(20),
	`isDefault` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_addresses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `wishlist_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`bookTitle` varchar(180) NOT NULL,
	`author` varchar(140) NOT NULL,
	`coverUrl` text,
	`priceAmount` int,
	`currency` varchar(8) NOT NULL DEFAULT 'UZS',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `wishlist_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `accountRole` varchar(16) DEFAULT 'BUYER' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `avatarUrl` text;--> statement-breakpoint
ALTER TABLE `users` ADD `phone` varchar(32);--> statement-breakpoint
ALTER TABLE `users` ADD `phoneVerified` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `avatarDisplayName` varchar(80);--> statement-breakpoint
CREATE INDEX `connected_accounts_user_index` ON `connected_accounts` (`userId`);--> statement-breakpoint
CREATE INDEX `order_events_order_index` ON `order_events` (`orderId`);--> statement-breakpoint
CREATE INDEX `orders_user_index` ON `orders` (`userId`);--> statement-breakpoint
CREATE INDEX `reviews_user_index` ON `reviews` (`userId`);--> statement-breakpoint
CREATE INDEX `user_addresses_user_index` ON `user_addresses` (`userId`);--> statement-breakpoint
CREATE INDEX `wishlist_items_user_index` ON `wishlist_items` (`userId`);