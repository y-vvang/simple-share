import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { sql } from "drizzle-orm";
import { SQLiteColumn } from "drizzle-orm/sqlite-core";

const client = createClient({
    url: process.env.TURSO_DATABASE_URL!,
    authToken: process.env.TURSO_AUTH_TOKEN!,
});
export const db = drizzle({ client });

export const c = (column: SQLiteColumn) => sql.raw(column.name);
