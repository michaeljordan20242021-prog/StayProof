CREATE TABLE `claims` (
	`desk` text NOT NULL,
	`op` text NOT NULL,
	`booking` text NOT NULL,
	`agent` text NOT NULL,
	`tx` text NOT NULL,
	`amount` text NOT NULL,
	`created` integer NOT NULL,
	PRIMARY KEY(`desk`, `op`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `claims_desk_booking_unique` ON `claims` (`desk`,`booking`);