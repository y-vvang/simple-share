import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { constants } from "@/lib/constants";
import { c, db } from "@/lib/db";
import { credentialUsage, fileChunks, files } from "@/lib/db/schema";
import { parseCredential, parseDeletePassword, sanitizeMime, sanitizeName } from "@/lib/validate";

class UploadAborted extends Error {}

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(request: NextRequest) {
    const sp = request.nextUrl.searchParams;
    const credential = parseCredential(sp.get("credential") ?? "");
    if (credential === null) return fail("无效凭证", 400);

    const name = sanitizeName(sp.get("name") ?? "");
    const mime = sanitizeMime(request.headers.get("content-type"));

    // 可选的按文件删除密码：bcryptjs 哈希后随文件行存储，空表示只能由管理密钥删除
    const pw = parseDeletePassword(request.headers.get("x-delete-password"));
    if (pw === null) return fail("删除密码编码无效", 400);
    if (pw.length > constants.upload.deletePasswordMax) return fail("删除密码过长", 400);
    const deleteHash = pw ? await bcrypt.hash(pw, 10) : null;

    const declared = Number(request.headers.get("content-length"));
    if (!Number.isInteger(declared) || declared < 0) return fail("缺少有效的 Content-Length", 400);

    const cap = constants.upload.perCredentialMaxBytes;

    // 预检配额：used_bytes 由触发器维护
    const [before] = await db
        .select({ usedBytes: credentialUsage.usedBytes })
        .from(credentialUsage)
        .where(eq(credentialUsage.credential, credential));
    if ((before?.usedBytes ?? 0) + declared > cap) return fail("超出该凭证可上传的总大小", 413);

    // 原子领取序号：last_seq 只增不回收，保证已分享的链接永不复用
    const [claimed] = await db
        .insert(credentialUsage)
        .values({ credential, usedBytes: 0, lastSeq: 1 })
        .onConflictDoUpdate({
            target: credentialUsage.credential,
            set: { lastSeq: sql`${c(credentialUsage.lastSeq)} + 1` },
        })
        .returning({ lastSeq: credentialUsage.lastSeq });
    const seq = claimed.lastSeq;

    // 先落 files 行（触发器立即累加 used_bytes），随后流式写入分块；失败即删除该行回滚
    const [row] = await db
        .insert(files)
        .values({ credential, seq, name, mime, size: declared, deleteHash, createdAt: new Date() })
        .returning({ id: files.id });
    const fileId = row.id;

    try {
        let written = 0;
        let chunkSeq = 0;
        let off = 0;
        const buf = Buffer.alloc(constants.upload.chunkBytes);
        // 分块按批落库：writeBatchChunks 块共用一次数据库往返
        let pending: { fileId: number; seq: number; data: Buffer }[] = [];
        const drain = async () => {
            if (pending.length === 0) return;
            await db.insert(fileChunks).values(pending);
            pending = [];
        };
        const flush = async (end: number) => {
            if (end === 0) return;
            chunkSeq += 1;
            // 复制出独立缓冲：入队后 buf 立即被复用继续填充
            pending.push({ fileId, seq: chunkSeq, data: Buffer.from(buf.subarray(0, end)) });
            if (pending.length >= constants.upload.writeBatchChunks) await drain();
        };

        if (request.body) {
            const reader = request.body.getReader();
            try {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    let v: Uint8Array = value;
                    while (v.length > 0) {
                        const take = Math.min(buf.length - off, v.length);
                        buf.set(v.subarray(0, take), off);
                        off += take;
                        v = v.subarray(take);
                        written += take;
                        if (written > declared) throw new UploadAborted("实际传输的数据超过声明的 Content-Length");
                        if (off === buf.length) {
                            await flush(buf.length);
                            off = 0;
                        }
                    }
                }
            } finally {
                await reader.cancel().catch(() => {});
            }
        }
        await flush(off);
        await drain();
        if (written !== declared) throw new UploadAborted("实际传输的数据与 Content-Length 不一致");
    } catch (e) {
        await db.delete(files).where(eq(files.id, fileId)).catch(() => {});
        const msg = e instanceof UploadAborted ? e.message : "上传中断，请重试";
        return fail(msg, 400);
    }

    // 复核：并发上传可能同时通过预检，以触发器维护的总数为最终裁决
    const [after] = await db
        .select({ usedBytes: credentialUsage.usedBytes })
        .from(credentialUsage)
        .where(eq(credentialUsage.credential, credential));
    if ((after?.usedBytes ?? 0) > cap) {
        await db.delete(files).where(eq(files.id, fileId)).catch(() => {});
        return fail("超出该凭证可上传的总大小", 413);
    }

    return Response.json({ ok: true, credential, seq, url: `/file/${credential}/${seq}` });
}
