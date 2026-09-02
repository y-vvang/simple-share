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

// 所有管理员操作集中在此页：输入 DELETE_SECRET_TOKEN 后可删除凭证下的文件（列表本身是公开能力）
export default function AdminPage() {
    const [token, setToken] = useState("");
    const [credential, setCredential] = useState("");
    const [data, setData] = useState<ListData | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const valid =
        constants.format.N.test(credential) &&
        Number(credential) >= constants.upload.credential.min &&
        Number(credential) <= constants.upload.credential.max;

    const fetchList = async () => {
        const res = await fetch(`/api/files?credential=${credential}`);
        const body = await res.json();
        if (!res.ok) {
            setData(null);
            setError(body.error ?? "查询失败");
            return;
        }
        setError("");
        setData(body);
    };

    const query = async () => {
        if (!valid || busy) return;
        setBusy(true);
        try {
            await fetchList();
        } catch {
            setError("网络错误");
        } finally {
            setBusy(false);
        }
    };

    const del = async (seq: number) => {
        if (busy) return;
        if (!window.confirm(`确定删除凭证 ${credential} 的第 ${seq} 个文件？`)) return;
        setBusy(true);
        try {
            const res = await fetch(`/api/admin/files?credential=${credential}&seq=${seq}`, {
                method: "DELETE",
                headers: { "x-admin-token": token },
            });
            if (!res.ok) {
                const body = await res.json().catch(() => null);
                setError(body?.error ?? "删除失败");
                return;
            }
            await fetchList();
        } catch {
            setError("网络错误");
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6">
            <section className="border border-mist bg-paper">
                <h2 className="border-b border-mist px-4 py-2 font-bold">管理</h2>
                <div className="flex flex-col gap-3 p-4">
                    <p className="text-sm text-gray">密钥为服务端环境变量 DELETE_SECRET_TOKEN，删除操作须凭密钥进行。</p>
                    <div className="flex flex-wrap items-center gap-3 text-sm">
                        <input
                            className="w-56 border border-mist bg-paper px-2 py-1 focus:border-blue focus:outline-none"
                            type="password"
                            value={token}
                            onChange={(e) => setToken(e.target.value)}
                            placeholder="管理密钥"
                            aria-label="管理密钥"
                        />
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
                            {busy ? "处理中…" : "查询"}
                        </button>
                    </div>
                    {error && <p className="text-sm font-bold">错误：{error}</p>}
                    {data && (
                        <div className="flex flex-col gap-2">
                            <p className="text-sm text-gray">
                                已用 {fmtBytes(data.used)} / {fmtBytes(constants.upload.perCredentialMaxBytes)} · 共 {data.files.length} 个文件
                            </p>
                            <FileTable credential={data.credential} files={data.files} onDelete={del} busy={busy} />
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}
