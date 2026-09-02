import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { credentialUsage, files } from "@/lib/db/schema";
import { parseCredential } from "@/lib/validate";

// 公开列表：任何人都可按凭证列出其下所有文件（删除仍需管理密钥）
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
