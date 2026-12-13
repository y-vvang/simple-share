import { and, asc, eq, gte } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { constants } from "@/lib/constants";
import { db } from "@/lib/db";
import { fileChunks, files } from "@/lib/db/schema";
import { parseCredential, parseSeq } from "@/lib/validate";

type Ctx = RouteContext<"/file/[credential]/[index]/raw">;

export async function GET(request: NextRequest, ctx: Ctx) {
    const { credential, index } = await ctx.params;
    const c = parseCredential(credential);
    const i = parseSeq(index);
    if (c === null || i === null) return new Response("Not Found", { status: 404 });

    const [file] = await db
        .select({ id: files.id, name: files.name, mime: files.mime, size: files.size })
        .from(files)
        .where(and(eq(files.credential, c), eq(files.seq, i)))
        .limit(1);
    if (!file) return new Response("Not Found", { status: 404 });

    const download = request.nextUrl.searchParams.get("dl") === "1";
    // Content-Disposition 的 ASCII 回退名 + RFC 5987 编码的原名
    const ascii = file.name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_").slice(0, 50) || "file";

    // 按批从数据库拉取并逐块流出：每次往返取 readBatchChunks 块，
    // 内存上界约为两批（在途一批 + 流队列一批），文件永不整读入内存
    let nextSeq = 1;
    const stream = new ReadableStream<Uint8Array>({
        async pull(controller) {
            const rows = await db
                .select({ data: fileChunks.data })
                .from(fileChunks)
                .where(and(eq(fileChunks.fileId, file.id), gte(fileChunks.seq, nextSeq)))
                .orderBy(asc(fileChunks.seq))
                .limit(constants.upload.readBatchChunks);
            if (rows.length === 0) {
                controller.close();
                return;
            }
            nextSeq += rows.length;
            for (const r of rows) controller.enqueue(r.data);
        },
    });

    return new Response(stream, {
        headers: {
            "Content-Type": file.mime,
            "Content-Length": String(file.size),
            "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(file.name)}`,
        },
    });
}
