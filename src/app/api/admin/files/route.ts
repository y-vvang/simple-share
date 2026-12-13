import { createHash, timingSafeEqual } from "node:crypto";
import { and, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { db, vacuum } from "@/lib/db";
import { files } from "@/lib/db/schema";
import { parseCredential, parseSeq } from "@/lib/validate";

// 管理操作统一凭据：请求头 x-admin-token 须等于环境变量 DELETE_SECRET_TOKEN
// （列表为公开能力，见 /api/files；此处只保留删除）
function authorized(request: NextRequest): boolean {
    const token = request.headers.get("x-admin-token") ?? "";
    const secret = process.env.DELETE_SECRET_TOKEN ?? "";
    if (!token || !secret) return false;
    return timingSafeEqual(
        createHash("sha256").update(token).digest(),
        createHash("sha256").update(secret).digest(),
    );
}

export async function DELETE(request: NextRequest) {
    if (!authorized(request)) return Response.json({ error: "密钥错误" }, { status: 401 });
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
    // 触发器已扣减 used_bytes 并清理分块；VACUUM 才把已删除字节从数据库文件中真正移除
    await vacuum();
    return Response.json({ ok: true });
}
