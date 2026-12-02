ALTER TABLE "users" ALTER COLUMN "monthly_token_allowance" SET DEFAULT 1000;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "free_tokens_used" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
UPDATE "users"
SET "free_tokens_used" = LEAST("tokens_used_this_month", 1000)
WHERE "plan_type" = 'free';