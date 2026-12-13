import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import FileDeleteForm from "@/components/file-delete-form";
import FilePreview from "@/components/file-preview";
import QrCard from "@/components/qr-code";
import TextPreview from "@/components/text-preview";
import { db } from "@/lib/db";
import { files } from "@/lib/db/schema";
import { fmtBytes } from "@/lib/format";
import { parseCredential, parseSeq } from "@/lib/validate";

type Props = PageProps<"/file/[credential]/[index]">;

// generateMetadata 与页面同请求共享这一次查询
const getFile = cache(async (credential: number, index: number) => {
    const [row] = await db
        .select({ name: files.name, mime: files.mime, size: files.size, deleteHash: files.deleteHash, createdAt: files.createdAt })
        .from(files)
        .where(and(eq(files.credential, credential), eq(files.seq, index)))
        .limit(1);
    return row ?? null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { credential, index } = await params;
    const c = parseCredential(credential);
    const i = parseSeq(index);
    if (c === null || i === null) notFound();
    const row = await getFile(c, i);
    if (!row) notFound();
    return { title: row.name };
}

export default async function FilePage({ params }: Props) {
    const { credential, index } = await params;
    const c = parseCredential(credential);
    const i = parseSeq(index);
    if (c === null || i === null) notFound();
    const row = await getFile(c, i);
    if (!row) notFound();

    const raw = `/file/${c}/${i}/raw`;
    const media = /^(image|video|audio)\//.test(row.mime);
    const isText = row.mime.startsWith("text/");

    return (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6">
            <section className="border border-mist bg-paper">
                <h2 className="border-b border-mist px-4 py-2 font-bold">文件信息</h2>
                <div className="flex flex-col gap-3 p-4">
                    <div className="flex flex-col gap-1 text-sm">
                        <div className="flex gap-4">
                            <span className="w-14 shrink-0 text-gray">文件名</span>
                            <span className="break-all font-bold">{row.name}</span>
                        </div>
                        <div className="flex gap-4">
                            <span className="w-14 shrink-0 text-gray">大小</span>
                            <span>{fmtBytes(row.size)}</span>
                        </div>
                        <div className="flex gap-4">
                            <span className="w-14 shrink-0 text-gray">类型</span>
                            <span className="break-all">{row.mime}</span>
                        </div>
                        <div className="flex gap-4">
                            <span className="w-14 shrink-0 text-gray">位置</span>
                            <span>
                                凭证 {c} · 第 {i} 个
                            </span>
                        </div>
                        <div className="flex gap-4">
                            <span className="w-14 shrink-0 text-gray">时间</span>
                            <span>{row.createdAt.toLocaleString("zh-CN")}</span>
                        </div>
                    </div>
                    {media && <FilePreview mime={row.mime} src={raw} />}
                    {isText && <TextPreview src={raw} />}
                    <div className="flex gap-3">
                        <a className="cursor-pointer bg-blue px-3 py-1.5 text-paper" href={`${raw}?dl=1`}>
                            下载
                        </a>
                        <a
                            className="cursor-pointer border border-mist px-3 py-1.5"
                            href={raw}
                            target="_blank"
                            rel="noreferrer"
                        >
                            新窗口打开
                        </a>
                    </div>
                    {row.deleteHash !== null && <FileDeleteForm credential={c} seq={i} />}
                    <div className="flex flex-wrap gap-4">
                        <div className="flex flex-col gap-1">
                            <span className="text-sm text-gray">文件页</span>
                            <QrCard />
                        </div>
                        <div className="flex flex-col gap-1">
                            <span className="text-sm text-gray">原始文件</span>
                            <QrCard suffix="/raw" />
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
