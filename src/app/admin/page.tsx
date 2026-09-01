"use client";

import { useState } from "react";
import { constants } from "@/lib/constants";
import { fmtBytes } from "@/lib/format";

interface AdminFile {
    seq: number;
    name: string;
    mime: string;
    size: number;
    createdAt: string;
}

interface AdminData {
    credential: number;
    used: number;
    files: AdminFile[];
}

// 所有管理员操作集中在此页：输入 DELETE_SECRET_TOKEN 后查询/删除凭证下的文件
export default function AdminPage() {
    const [token, setToken] = useState("");
    const [credential, setCredential] = useState("");
    const [data, setData] = useState<AdminData | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const valid =
        constants.format.N.test(credential) &&
        Number(credential) >= constants.upload.credential.min &&
        Number(credential) <= constants.upload.credential.max;

    const headers = () => ({ "x-admin-token": token });

    const fetchList = async () => {
        const res = await fetch(`/api/admin/files?credential=${credential}`, { headers: headers() });
        if (res.status === 401) {
            setData(null);
            setError("密钥错误");
            return;
        }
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
                headers: headers(),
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
                    <p className="text-sm text-gray">密钥为服务端环境变量 DELETE_SECRET_TOKEN，所有管理操作须凭密钥进行。</p>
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
                            {data.files.length === 0 ? (
                                <p className="text-sm text-gray">该凭证下暂无文件</p>
                            ) : (
                                <table className="w-full border-collapse text-sm">
                                    <thead>
                                        <tr>
                                            <th className="border border-mist px-2 py-1 text-left">序号</th>
                                            <th className="border border-mist px-2 py-1 text-left">文件名</th>
                                            <th className="border border-mist px-2 py-1 text-left">大小</th>
                                            <th className="border border-mist px-2 py-1 text-left">时间</th>
                                            <th className="border border-mist px-2 py-1 text-left">操作</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {data.files.map((f) => (
                                            <tr key={f.seq}>
                                                <td className="border border-mist px-2 py-1">{f.seq}</td>
                                                <td className="border border-mist px-2 py-1">
                                                    <a className="text-blue underline" href={`/file/${data.credential}/${f.seq}`}>
                                                        {f.name}
                                                    </a>
                                                </td>
                                                <td className="border border-mist px-2 py-1">{fmtBytes(f.size)}</td>
                                                <td className="border border-mist px-2 py-1">
                                                    {new Date(f.createdAt).toLocaleString("zh-CN")}
                                                </td>
                                                <td className="border border-mist px-2 py-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => del(f.seq)}
                                                        disabled={busy}
                                                        className="cursor-pointer border border-mist px-2 py-0.5 disabled:cursor-default disabled:text-smoke"
                                                    >
                                                        删除
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}
