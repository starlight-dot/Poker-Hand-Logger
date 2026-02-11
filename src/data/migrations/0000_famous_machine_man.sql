CREATE TABLE `hands` (
	`id` text PRIMARY KEY NOT NULL,
	`tournament_id` text NOT NULL,
	`level_id` text NOT NULL,
	`hand_number` integer NOT NULL,
	`events` text NOT NULL,
	`hero_position` text NOT NULL,
	`hero_cards` text NOT NULL,
	`board` text,
	`winners` text NOT NULL,
	`final_pot` integer NOT NULL,
	`final_pot_bb` integer NOT NULL,
	`result` text NOT NULL,
	`player_count` integer NOT NULL,
	`remaining_stack` integer,
	`total_players` integer,
	`remaining_players` integer,
	`created_at` text NOT NULL,
	FOREIGN KEY (`tournament_id`) REFERENCES `tournaments`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`level_id`) REFERENCES `levels`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `levels` (
	`id` text PRIMARY KEY NOT NULL,
	`tournament_id` text NOT NULL,
	`label` text NOT NULL,
	`sb` integer NOT NULL,
	`bb` integer NOT NULL,
	`ante` integer DEFAULT 0 NOT NULL,
	`ante_mode` text DEFAULT 'bb_ante' NOT NULL,
	`sort_order` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`tournament_id`) REFERENCES `tournaments`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `tournaments` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`table_type` integer NOT NULL,
	`is_online` integer DEFAULT false,
	`created_at` text NOT NULL
);
