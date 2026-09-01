import { and, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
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

    // 逐块从数据库拉取并流出，内存占用不超过单个分块
    let seq = 0;
    const stream = new ReadableStream<Uint8Array>({
        async pull(controller) {
            const [chunk] = await db
                .select({ data: fileChunks.data })
                .from(fileChunks)
                .where(and(eq(fileChunks.fileId, file.id), eq(fileChunks.seq, seq + 1)))
                .limit(1);
            if (!chunk) {
                controller.close();
                return;
            }
            seq += 1;
            controller.enqueue(chunk.data);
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
