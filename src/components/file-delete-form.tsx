"use client";

import Link from "next/link";
import { useState } from "react";

// 文件页上的按文件删除表单：仅上传时设置了删除密码的文件渲染（无密码文件只能走管理页）
export default function FileDeleteForm({ credential, seq }: { credential: number; seq: number }) {
    const [pw, setPw] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [done, setDone] = useState(false);

    const del = async () => {
        if (busy || !pw) return;
        setBusy(true);
        setError("");
        try {
            const res = await fetch(`/api/files?credential=${credential}&seq=${seq}`, {
                method: "DELETE",
                // 百分号编码：浏览器 fetch 的头值不容许非 Latin-1 字符（如中文密码）
                headers: { "x-delete-password": encodeURIComponent(pw) },
            });
            if (!res.ok) {
                const body = await res.json().catch(() => null);
                setError(body?.error ?? "删除失败");
                return;
            }
            setDone(true);
        } catch {
            setError("网络错误");
        } finally {
            setBusy(false);
        }
    };

    if (done) {
        return (
            <p className="text-sm font-bold">
                文件已删除 · <Link className="text-blue underline" href="/">返回首页</Link>
            </p>
        );
    }

    return (
        <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3 text-sm">
                <input
                    className="w-36 border border-mist bg-paper px-2 py-1 focus:border-blue focus:outline-none"
                    type="password"
                    value={pw}
                    onChange={(e) => setPw(e.target.value)}
                    placeholder="删除密码"
                    aria-label="删除密码"
                />
                <button
                    type="button"
                    onClick={del}
                    disabled={!pw || busy}
                    className="cursor-pointer border border-mist px-3 py-1 disabled:cursor-default disabled:text-smoke"
                >
                    {busy ? "删除中…" : "删除文件"}
                </button>
            </div>
            {error && <p className="text-sm font-bold">错误：{error}</p>}
        </div>
    );
}
