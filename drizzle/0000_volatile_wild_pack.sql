CREATE TABLE `cards` (
	`owner` text NOT NULL,
	`id` text NOT NULL,
	`rev` integer NOT NULL,
	`body` text NOT NULL,
	PRIMARY KEY(`owner`, `id`, `rev`)
);
