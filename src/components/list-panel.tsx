"use client";

import { useState } from "react";
import FileTable, { type FileRow } from "@/components/file-table";
import { constants } from "@/lib/constants";
import { fmtBytes } from "@/lib/format";

interface ListData {
    credential: number;
    used: number;
    files: FileRow[];
}

// 任何人输入凭证即可列出其下所有文件（只读，删除仍需到管理页）
export default function ListPanel() {
    const [credential, setCredential] = useState("");
    const [data, setData] = useState<ListData | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const valid =
        constants.format.N.test(credential) &&
        Number(credential) >= constants.upload.credential.min &&
        Number(credential) <= constants.upload.credential.max;

    const query = async () => {
        if (!valid || busy) return;
        setBusy(true);
        setError("");
        try {
            const res = await fetch(`/api/files?credential=${credential}`);
            const body = await res.json();
            if (!res.ok) {
                setData(null);
                setError(body.error ?? "查询失败");
                return;
            }
            setData(body);
        } catch {
            setError("网络错误");
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3 text-sm">
                <input
                    className="w-28 border border-mist bg-paper px-2 py-1 focus:border-blue focus:outline-none"
                    value={credential}
                    onChange={(e) => setCredential(e.target.value.trim())}
                    inputMode="numeric"
                    placeholder="凭证"
                    aria-label="凭证"
                />
                <button
                    type="button"
                    onClick={query}
                    disabled={!valid || busy}
                    className="cursor-pointer bg-blue px-4 py-1.5 text-paper disabled:cursor-default disabled:bg-smoke"
                >
                    {busy ? "查询中…" : "列出文件"}
                </button>
                {data && (
                    <span className="text-gray">
                        已用 {fmtBytes(data.used)} / {fmtBytes(constants.upload.perCredentialMaxBytes)}
                    </span>
                )}
            </div>
            {error && <p className="text-sm font-bold">错误：{error}</p>}
            {data && <FileTable credential={data.credential} files={data.files} />}
        </div>
    );
}
