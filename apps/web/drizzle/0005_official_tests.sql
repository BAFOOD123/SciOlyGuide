CREATE TABLE `official_attempts` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`test_id` text NOT NULL,
	`event` text NOT NULL,
	`score` real NOT NULL,
	`max_score` real NOT NULL,
	`duration_ms` integer,
	`kind` text NOT NULL,
	`detail` text,
	`finished_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `official_attempts_user_idx` ON `official_attempts` (`user_id`,`finished_at`);