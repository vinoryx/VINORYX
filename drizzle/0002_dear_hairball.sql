CREATE TABLE `access_directory_events` (
	`id` text PRIMARY KEY NOT NULL,
	`person_id` text NOT NULL,
	`actor_user_id` text NOT NULL,
	`action` text NOT NULL,
	`created_at` integer NOT NULL,
	`details` text DEFAULT '{}' NOT NULL
);
--> statement-breakpoint
CREATE INDEX `access_directory_events_person_created` ON `access_directory_events` (`person_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `access_directory_state` (
	`slot` integer PRIMARY KEY NOT NULL,
	`initialized_at` integer NOT NULL,
	`seed_marker` text NOT NULL,
	CONSTRAINT "access_directory_singleton" CHECK("access_directory_state"."slot" = 1)
);
--> statement-breakpoint
CREATE TABLE `access_people` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`organization` text DEFAULT '' NOT NULL,
	`state` text NOT NULL,
	`user_id` text,
	`revision` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`last_operation_id` text NOT NULL,
	CONSTRAINT "access_people_state" CHECK("access_people"."state" in ('allowed', 'paused', 'removed')),
	CONSTRAINT "access_people_normalized_email" CHECK("access_people"."email" = lower("access_people"."email")),
	CONSTRAINT "access_people_revision" CHECK("access_people"."revision" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `access_people_email_unique` ON `access_people` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `access_people_user_id_unique` ON `access_people` (`user_id`);--> statement-breakpoint
CREATE INDEX `access_people_state_updated` ON `access_people` (`state`,`updated_at`);