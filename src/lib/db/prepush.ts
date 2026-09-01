import { sql } from "drizzle-orm";
import { db } from "./index";

// drizzle-kit push 重建表时触发器会随表丢弃，push 前先清理旧触发器，由 postpush 重建
(async () => {
    try {
        await db.run(sql`drop trigger if exists files_after_insert`);
        await db.run(sql`drop trigger if exists files_after_delete`);
    } catch (e) {
        console.error(e);
        process.exitCode = 1;
    }
})();
