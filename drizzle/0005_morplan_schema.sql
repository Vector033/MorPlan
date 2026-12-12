CREATE SCHEMA IF NOT EXISTS "morplan";
--> statement-breakpoint
REVOKE ALL ON SCHEMA "morplan" FROM anon, authenticated;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA "morplan" REVOKE ALL ON TABLES FROM anon, authenticated;
--> statement-breakpoint
ALTER TABLE IF EXISTS "public"."events" SET SCHEMA "morplan";
--> statement-breakpoint
ALTER TABLE IF EXISTS "public"."rag_chunks" SET SCHEMA "morplan";
--> statement-breakpoint
ALTER TABLE IF EXISTS "public"."shares" SET SCHEMA "morplan";
--> statement-breakpoint
ALTER TABLE IF EXISTS "public"."workspaces" SET SCHEMA "morplan";
--> statement-breakpoint
ALTER TABLE IF EXISTS "public"."rate_limits" SET SCHEMA "morplan";
--> statement-breakpoint
ALTER TABLE IF EXISTS "public"."curricula" SET SCHEMA "morplan";
--> statement-breakpoint
ALTER TABLE IF EXISTS "public"."regulations" SET SCHEMA "morplan";
--> statement-breakpoint
REVOKE ALL ON TABLE
	"morplan"."events",
	"morplan"."rag_chunks",
	"morplan"."shares",
	"morplan"."workspaces",
	"morplan"."rate_limits",
	"morplan"."curricula",
	"morplan"."regulations"
FROM anon, authenticated;
