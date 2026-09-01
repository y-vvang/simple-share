import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: "./.env.local" });

const url = process.env.TURSO_DATABASE_URL!;

export default defineConfig({
    schema: "./src/lib/db/schema.ts",
    out: "./drizzle",
    dialect: "turso",
    dbCredentials: {
        url,
        authToken: url.startsWith("file:") ? undefined : process.env.TURSO_AUTH_TOKEN,
    },
});