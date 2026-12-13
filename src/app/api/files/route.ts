import bcrypt from "bcryptjs";
import { and, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { db, vacuum } from "@/lib/db";
import { credentialUsage, files } from "@/lib/db/schema";
import { parseCredential, parseDeletePassword, parseSeq } from "@/lib/validate";

// 公开列表：任何人都可按凭证列出其下所有文件；
// 按文件删除走 DELETE：上传时设置了删除密码的文件，凭密码即可删除（无密码文件仅管理密钥可删）
export async function GET(request: NextRequest) {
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
    const sp = request.nextUrl.searchParams;
    const credential = parseCredential(sp.get("credential") ?? "");
    const seq = parseSeq(sp.get("seq") ?? "");
    if (credential === null || seq === null) return Response.json({ error: "无效参数" }, { status: 400 });
    const pw = parseDeletePassword(request.headers.get("x-delete-password"));
    if (pw === null) return Response.json({ error: "删除密码编码无效" }, { status: 400 });

    const [row] = await db
        .select({ id: files.id, deleteHash: files.deleteHash })
        .from(files)
        .where(and(eq(files.credential, credential), eq(files.seq, seq)))
        .limit(1);
    if (!row) return Response.json({ error: "文件不存在" }, { status: 404 });
    if (row.deleteHash === null) return Response.json({ error: "该文件未设置删除密码" }, { status: 403 });
    if (!pw || !(await bcrypt.compare(pw, row.deleteHash))) {
        return Response.json({ error: "删除密码错误" }, { status: 403 });
    }

    // 只删 files 行：触发器负责扣减 used_bytes 并清理分块；VACUUM 才真正释放已删除字节
    await db.delete(files).where(eq(files.id, row.id));
    await vacuum();
    return Response.json({ ok: true });
}
