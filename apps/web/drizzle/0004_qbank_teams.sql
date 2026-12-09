CREATE TABLE `bookmarks` (
	`user_id` text NOT NULL,
	`qid` text NOT NULL,
	`event` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`user_id`, `qid`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `qb_answers` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`run_id` text,
	`event` text NOT NULL,
	`topic` text NOT NULL,
	`qid` text NOT NULL,
	`correct` integer NOT NULL,
	`answered_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`run_id`) REFERENCES `qb_runs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `qb_answers_user_idx` ON `qb_answers` (`user_id`,`answered_at`);--> statement-breakpoint
CREATE INDEX `qb_answers_user_qid_idx` ON `qb_answers` (`user_id`,`qid`);--> statement-breakpoint
CREATE TABLE `qb_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`events` text NOT NULL,
	`mode` text NOT NULL,
	`config` text NOT NULL,
	`title` text,
	`assignment_id` text,
	`total` integer NOT NULL,
	`score` integer NOT NULL,
	`duration_ms` integer,
	`started_at` integer NOT NULL,
	`finished_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`assignment_id`) REFERENCES `team_assignments`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `qb_runs_user_idx` ON `qb_runs` (`user_id`,`finished_at`);--> statement-breakpoint
CREATE INDEX `qb_runs_assignment_idx` ON `qb_runs` (`assignment_id`);--> statement-breakpoint
CREATE TABLE `question_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`qid` text NOT NULL,
	`reason` text NOT NULL,
	`detail` text,
	`status` text DEFAULT 'open' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `question_reports_qid_idx` ON `question_reports` (`qid`);--> statement-breakpoint
CREATE TABLE `team_assignments` (
	`id` text PRIMARY KEY NOT NULL,
	`team_id` text NOT NULL,
	`created_by` text NOT NULL,
	`title` text NOT NULL,
	`share` text NOT NULL,
	`due_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `team_assignments_team_idx` ON `team_assignments` (`team_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `team_members` (
	`team_id` text NOT NULL,
	`user_id` text NOT NULL,
	`role` text NOT NULL,
	`joined_at` integer NOT NULL,
	PRIMARY KEY(`team_id`, `user_id`),
	FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `team_members_user_idx` ON `team_members` (`user_id`);--> statement-breakpoint
CREATE TABLE `teams` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`code` text NOT NULL,
	`owner_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `teams_code_idx` ON `teams` (`code`);--> statement-breakpoint
CREATE TABLE `user_settings` (
	`user_id` text PRIMARY KEY NOT NULL,
	`daily_goal` integer DEFAULT 20 NOT NULL,
	`level` integer DEFAULT 3 NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `qb_runs` (`id`, `user_id`, `events`, `mode`, `config`, `total`, `score`, `started_at`, `finished_at`)
SELECT `id`, `user_id`, '["anatomy-physiology"]', `mode`, '{}', `total`, `score`, `finished_at`, `finished_at` FROM `anatomy_runs`;
--> statement-breakpoint
INSERT INTO `qb_answers` (`id`, `user_id`, `run_id`, `event`, `topic`, `qid`, `correct`, `answered_at`)
SELECT `id`, `user_id`, `run_id`, 'anatomy-physiology', `topic`, 'anatomy-physiology:' || `topic` || ':legacy', `correct`, `answered_at` FROM `anatomy_answers`;
