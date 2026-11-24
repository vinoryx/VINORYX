CREATE TABLE `memberships` (
	`user_id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`status` text NOT NULL,
	`requested_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	CONSTRAINT "valid_status" CHECK("memberships"."status" in ('pending', 'approved', 'denied', 'revoked'))
);
--> statement-breakpoint
CREATE INDEX `memberships_status_updated` ON `memberships` (`status`,`updated_at`);--> statement-breakpoint
CREATE TABLE `site_owner` (
	`slot` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	CONSTRAINT "single_owner" CHECK("site_owner"."slot" = 1)
);
