CREATE TABLE "lifetime_token_grants" (
	"email_hash" varchar(64) PRIMARY KEY NOT NULL,
	"tokens_used" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
