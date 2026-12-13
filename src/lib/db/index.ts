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

// SQLite 的 DELETE 只把页挂入 freelist，字节仍留在文件里；VACUUM 重写数据库才真正释放。
// 失败不抛：若数据库服务（如某些 Turso 版本）不支持，删除本身已完成，仅记日志。
export async function vacuum() {
    await db.run(sql`vacuum`).catch((e) => console.error("vacuum:", e));
}
