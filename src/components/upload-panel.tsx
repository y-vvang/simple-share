"use client";

import { useEffect, useRef, useState } from "react";
import QrCode from "@/components/qr-code";
import { constants } from "@/lib/constants";
import { fmtBytes } from "@/lib/format";

interface Quota {
    credential: string;
    used: number;
    cap: number;
    remaining: number;
}

interface UploadResult {
    ok: boolean;
    credential: number;
    seq: number;
    url: string;
}

export default function UploadPanel() {
    const [credential, setCredential] = useState("");
    const [quota, setQuota] = useState<Quota | null>(null);    const [file, setFile] = useState<File | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [result, setResult] = useState<UploadResult | null>(null);
    const [copied, setCopied] = useState(false);
    const [quotaTick, setQuotaTick] = useState(0);
    const fileInput = useRef<HTMLInputElement>(null);

    const valid =
        constants.format.N.test(credential) &&
        Number(credential) >= constants.upload.credential.min &&
        Number(credential) <= constants.upload.credential.max;

    useEffect(() => {
        if (!valid) return;
        const timer = setTimeout(async () => {
            try {
                const res = await fetch(`/api/quota?credential=${credential}`);
                if (res.ok) setQuota({ ...(await res.json()), credential });
            } catch {
                // 配额显示失败不阻塞上传
            }
        }, 250);
        return () => clearTimeout(timer);
    }, [credential, valid, quotaTick]);

    // 只显示当前输入凭证对应的最新配额，输入变化时旧值自然失效
    const currentQuota = quota && quota.credential === credential ? quota : null;

    const upload = async () => {
        if (!valid || !file || busy) return;
        setBusy(true);
        setError("");
        setResult(null);
        setCopied(false);
        try {
            const res = await fetch(
                `/api/upload?credential=${credential}&name=${encodeURIComponent(file.name)}`,
                {
                    method: "POST",
                    headers: { "Content-Type": file.type || "application/octet-stream" },
                    body: file,
                },
            );
            const data = await res.json();
            if (!res.ok) {
                setError(data.error ?? "上传失败");
            } else {
                setResult(data);
                setFile(null);
                if (fileInput.current) fileInput.current.value = "";
                setQuotaTick((t) => t + 1);
            }
        } catch {
            setError("网络错误");
        } finally {
            setBusy(false);
        }
    };

    const url = result ? `${window.location.origin}${result.url}` : "";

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
            <div className="flex flex-wrap items-center gap-3 text-sm">
                <label className="flex items-center gap-2">
                    <span>凭证</span>
                    <input
                        className="w-28 border border-mist bg-paper px-2 py-1 focus:border-blue focus:outline-none"
                        value={credential}
                        onChange={(e) => setCredential(e.target.value.trim())}
                        inputMode="numeric"
                        placeholder="正整数"
                        aria-label="凭证"
                    />
                </label>
                {currentQuota && (
                    <span className="text-gray">
                        已用 {fmtBytes(currentQuota.used)} / {fmtBytes(currentQuota.cap)}
                    </span>
                )}
            </div>
            <input
                ref={fileInput}
                type="file"
                className="text-sm"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                aria-label="选择文件"
            />
            {file && currentQuota && file.size > currentQuota.remaining && (
                <p className="text-sm font-bold">该文件超出此凭证的剩余额度（{fmtBytes(currentQuota.remaining)}）</p>
            )}
            <button
                type="button"
                onClick={upload}
                disabled={!valid || !file || busy}
                className="w-fit cursor-pointer bg-blue px-4 py-1.5 text-paper disabled:cursor-default disabled:bg-smoke"
            >
                {busy ? "上传中…" : "上传"}
            </button>
            {error && <p className="text-sm font-bold">错误：{error}</p>}
            {result && (
                <div className="flex flex-col gap-3 border border-mist p-3">
                    <div className="flex flex-wrap items-center gap-3">
                        <a className="break-all text-blue underline" href={result.url}>
                            {url}
                        </a>
                        <button
                            type="button"
                            onClick={copy}
                            className="cursor-pointer border border-mist px-2 py-0.5 text-sm"
                        >
                            {copied ? "已复制" : "复制"}
                        </button>
                    </div>
                    <p className="text-sm text-gray">
                        凭证 {result.credential} · 第 {result.seq} 个文件
                    </p>
                    {url.length <= constants.qr.maxUrlLength && <QrCode text={url} />}
                </div>
            )}
        </div>
    );
}
