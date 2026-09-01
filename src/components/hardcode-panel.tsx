"use client";

import { useState } from "react";
import QrCode from "@/components/qr-code";
import { constants } from "@/lib/constants";
import { fmtBytes } from "@/lib/format";
import { encodeHardcode } from "@/lib/hardcode";

function readAsDataURL(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}

// 硬编码分享：文件 base64 直接编进 /h#... 链接，不经过服务器存储
export default function HardcodePanel() {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [url, setUrl] = useState("");
    const [copied, setCopied] = useState(false);

    const pick = async (file: File | null) => {
        setUrl("");
        setError("");
        setCopied(false);
        if (!file) return;
        if (file.size > constants.hardcode.maxBytes) {
            setError(`文件过大：硬编码分享上限为 ${fmtBytes(constants.hardcode.maxBytes)}`);
            return;
        }
        setBusy(true);
        try {
            const dataURL = await readAsDataURL(file);
            const hash = encodeHardcode(
                file.name,
                file.type || "application/octet-stream",
                dataURL.split(",")[1] ?? "",
            );
            setUrl(`${window.location.origin}/h#${hash}`);
        } catch {
            setError("读取文件失败");
        } finally {
            setBusy(false);
        }
    };

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(url);
        } catch {
            const ta = document.createElement("textarea");
            ta.value = url;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            ta.remove();
        }
        setCopied(true);
    };

    return (
        <div className="flex flex-col gap-3">
            <p className="text-sm text-gray">
                文件内容将以 base64 编入链接本身，不占用服务器存储；适合小文件，链接较长。
            </p>
            <input
                type="file"
                className="text-sm"
                disabled={busy}
                onChange={(e) => pick(e.target.files?.[0] ?? null)}
                aria-label="选择文件"
            />
            {busy && <p className="text-sm text-gray">编码中…</p>}
            {error && <p className="text-sm font-bold">错误：{error}</p>}
            {url && (
                <div className="flex flex-col gap-3 border border-mist p-3">
                    <div className="flex flex-wrap items-center gap-3">
                        <a className="break-all text-blue underline" href={url}>
                            {url.slice(0, 120)}
                            {url.length > 120 ? "…" : ""}
                        </a>
                        <button
                            type="button"
                            onClick={copy}
                            className="cursor-pointer border border-mist px-2 py-0.5 text-sm"
                        >
                            {copied ? "已复制" : "复制"}
                        </button>
                    </div>
                    {url.length <= constants.qr.maxUrlLength && <QrCode text={url} />}
                </div>
            )}
        </div>
    );
}
