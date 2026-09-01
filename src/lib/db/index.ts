import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { sql } from "drizzle-orm";
import { SQLiteColumn } from "drizzle-orm/sqlite-core";

// 生产为 Turso Cloud；本地开发使用 sqlite3 文件（file: URL，此时不需要 authToken）
const url = process.env.TURSO_DATABASE_URL!;

const client = createClient({
    url,
    authToken: url.startsWith("file:") ? undefined : process.env.TURSO_AUTH_TOKEN!,
});
export const db = drizzle({ client });

// 在手写 SQL（触发器等）中以非限定名引用列
export const c = (column: SQLiteColumn) => sql.raw(column.name);
