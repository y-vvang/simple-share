"use client";

import { useMemo, useSyncExternalStore } from "react";
import FilePreview from "@/components/file-preview";
import QrCard from "@/components/qr-code";
import { fmtBytes } from "@/lib/format";
import { decodeHardcode, hardcodeText } from "@/lib/hardcode";

// 硬编码查看器：文件内容在 URL 的 # 之后，由浏览器本地解码，服务器不参与
const subscribe = () => () => {};

export default function HardcodeViewer() {
    const hash = useSyncExternalStore(
        subscribe,
        () => window.location.hash,
        () => "",
    );
    const payload = useMemo(() => decodeHardcode(hash.slice(1)), [hash]);

    if (!payload) {
        return (
            <div className="mx-auto w-full max-w-3xl px-4 py-6">
                <section className="border border-mist bg-paper p-4 text-center text-sm">
                    链接无效或未携带文件内容
                </section>
            </div>
        );
    }

    const dataUrl = `data:${payload.mime};base64,${payload.dataB64}`;
    const media = /^(image|video|audio)\//.test(payload.mime);
    const isText = payload.mime.startsWith("text/");

    return (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6">
            <section className="border border-mist bg-paper">
                <h2 className="border-b border-mist px-4 py-2 font-bold">文件信息</h2>
                <div className="flex flex-col gap-3 p-4">
                    <div className="flex flex-col gap-1 text-sm">
                        <div className="flex gap-4">
                            <span className="w-14 shrink-0 text-gray">文件名</span>
                            <span className="break-all font-bold">{payload.name}</span>
                        </div>
                        <div className="flex gap-4">
                            <span className="w-14 shrink-0 text-gray">大小</span>
                            <span>{fmtBytes(payload.size)}</span>
                        </div>
                        <div className="flex gap-4">
                            <span className="w-14 shrink-0 text-gray">类型</span>
                            <span className="break-all">{payload.mime}</span>
                        </div>
                        <div className="flex gap-4">
                            <span className="w-14 shrink-0 text-gray">来源</span>
                            <span>链接携带，未存储于服务器</span>
                        </div>
                    </div>
                    {media && <FilePreview mime={payload.mime} src={dataUrl} />}
                    {isText && (
                        <pre className="max-h-[560px] overflow-auto whitespace-pre-wrap border border-mist bg-paper p-3 font-mono text-sm">
                            {hardcodeText(payload.dataB64)}
                        </pre>
                    )}
                    <a className="w-fit cursor-pointer bg-blue px-3 py-1.5 text-paper" href={dataUrl} download={payload.name}>
                        下载
                    </a>
                    <QrCard />
                </div>
            </section>
        </div>
    );
}
