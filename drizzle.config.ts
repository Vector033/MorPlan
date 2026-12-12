import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local" });

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  schemaFilter: ["morplan"],
  migrations: { schema: "morplan", table: "__drizzle_migrations" },
  dbCredentials: { url: process.env.DATABASE_URL! },
});
