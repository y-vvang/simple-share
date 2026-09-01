import { createHash, timingSafeEqual } from "node:crypto";
import { and, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { credentialUsage, files } from "@/lib/db/schema";
import { parseCredential, parseSeq } from "@/lib/validate";

// 管理操作统一凭据：请求头 x-admin-token 须等于环境变量 DELETE_SECRET_TOKEN
function authorized(request: NextRequest): boolean {
    const token = request.headers.get("x-admin-token") ?? "";
    const secret = process.env.DELETE_SECRET_TOKEN ?? "";
    if (!token || !secret) return false;
    return timingSafeEqual(
        createHash("sha256").update(token).digest(),
        createHash("sha256").update(secret).digest(),
    );
}

const denied = () => Response.json({ error: "密钥错误" }, { status: 401 });

export async function GET(request: NextRequest) {
    if (!authorized(request)) return denied();
    const credential = parseCredential(request.nextUrl.searchParams.get("credential") ?? "");
    if (credential === null) return Response.json({ error: "无效凭证" }, { status: 400 });
    const rows = await db
        .select({ seq: files.seq, name: files.name, mime: files.mime, size: files.size, createdAt: files.createdAt })
        .from(files)
        .where(eq(files.credential, credential))
        .orderBy(files.seq);
    const [usage] = await db
        .select({ usedBytes: credentialUsage.usedBytes })
        .from(credentialUsage)
        .where(eq(credentialUsage.credential, credential));
    return Response.json({
        credential,
        used: usage?.usedBytes ?? 0,
        files: rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
    });
}

export async function DELETE(request: NextRequest) {
    if (!authorized(request)) return denied();
    const sp = request.nextUrl.searchParams;
    const credential = parseCredential(sp.get("credential") ?? "");
    const seq = parseSeq(sp.get("seq") ?? "");
    if (credential === null || seq === null) return Response.json({ error: "无效参数" }, { status: 400 });
    // 只删 files 行：触发器负责扣减 used_bytes 并清理分块
    const deleted = await db
        .delete(files)
        .where(and(eq(files.credential, credential), eq(files.seq, seq)))
        .returning({ id: files.id });
    if (deleted.length === 0) return Response.json({ error: "文件不存在" }, { status: 404 });
    return Response.json({ ok: true });
}
