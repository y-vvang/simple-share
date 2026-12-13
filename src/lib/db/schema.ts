import { blob, index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const files = sqliteTable(
    "files",
    {
        id: integer("id").primaryKey({ autoIncrement: true }),
        credential: integer("credential").notNull(),
        // 凭证内的序号（第几个文件）。由 credential_usage.last_seq 原子分配，只增不回收，
        // 保证已分享出去的 /file/{credential}/{seq} 链接永不指向新文件
        seq: integer("seq").notNull(),
        name: text("name").notNull(),
        mime: text("mime").notNull(),
        size: integer("size").notNull(),
        // 可选的按文件删除密码的 bcryptjs 哈希；为空表示该文件只能由管理密钥删除
        deleteHash: text("delete_hash"),
        createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    },
    (t) => [
        uniqueIndex("files_credential_seq_uq").on(t.credential, t.seq),
        index("files_credential_idx").on(t.credential),
    ],
);

export const fileChunks = sqliteTable(
    "file_chunks",
    {
        fileId: integer("file_id").notNull(),
        seq: integer("seq").notNull(),
        data: blob("data", { mode: "buffer" }).notNull(),
    },
    (t) => [primaryKey({ columns: [t.fileId, t.seq] })],
);

// 每个凭证已上传的总字节数由触发器维护；last_seq 由应用在领取序号时原子递增
export const credentialUsage = sqliteTable("credential_usage", {
    credential: integer("credential").primaryKey(),
    usedBytes: integer("used_bytes").notNull().default(0),
    lastSeq: integer("last_seq").notNull().default(0),
});
