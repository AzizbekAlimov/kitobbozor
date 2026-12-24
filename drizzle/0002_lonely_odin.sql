CREATE TABLE `notification_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`orderId` int NOT NULL,
	`provider` varchar(32) NOT NULL,
	`status` varchar(20) NOT NULL,
	`recipientMasked` varchar(32),
	`attempts` int NOT NULL DEFAULT 1,
	`providerMessageId` varchar(128),
	`errorCode` varchar(64),
	`errorMessage` text,
	`httpStatus` int,
	`sentAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `notification_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `notification_logs_order_index` ON `notification_logs` (`orderId`);--> statement-breakpoint
CREATE INDEX `notification_logs_provider_status_index` ON `notification_logs` (`provider`,`status`);--> statement-breakpoint
CREATE INDEX `notification_logs_created_at_index` ON `notification_logs` (`createdAt`);