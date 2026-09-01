import { sql } from "drizzle-orm";
import { c, db } from "./index";
import { credentialUsage, fileChunks, files } from "./schema";

// files 插入/删除时由触发器维护 credential_usage.used_bytes（每凭证总字节数），
// 并在删除时级联清理分块，应用代码不做这两件事
(async () => {
    try {
        await db.run(sql`
            create trigger if not exists files_after_insert
            after insert on ${files}
            begin
                insert or ignore into ${credentialUsage} (${c(credentialUsage.credential)}, ${c(credentialUsage.usedBytes)}, ${c(credentialUsage.lastSeq)})
                values (new.${c(files.credential)}, 0, 0);
                update ${credentialUsage}
                set ${c(credentialUsage.usedBytes)} = ${c(credentialUsage.usedBytes)} + new.${c(files.size)}
                where ${c(credentialUsage.credential)} = new.${c(files.credential)};
            end
        `);
        await db.run(sql`
            create trigger if not exists files_after_delete
            after delete on ${files}
            begin
                update ${credentialUsage}
                set ${c(credentialUsage.usedBytes)} = ${c(credentialUsage.usedBytes)} - old.${c(files.size)}
                where ${c(credentialUsage.credential)} = old.${c(files.credential)};
                delete from ${fileChunks} where ${c(fileChunks.fileId)} = old.${c(files.id)};
            end
        `);
    } catch (e) {
        console.error(e);
        process.exitCode = 1;
    }
})();
