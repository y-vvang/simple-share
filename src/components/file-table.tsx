"use client";

import { fmtBytes } from "@/lib/format";

export interface FileRow {
    seq: number;
    name: string;
    mime: string;
    size: number;
    createdAt: string;
}

// 凭证下的文件列表表格；传入 onDelete 时显示删除列（管理页）
export default function FileTable({
    credential,
    files,
    onDelete,
    busy = false,
}: {
    credential: number;
    files: FileRow[];
    onDelete?: (seq: number) => void;
    busy?: boolean;
}) {
    if (files.length === 0) {
        return <p className="text-sm text-gray">该凭证下暂无文件</p>;
    }
    return (
        <table className="w-full border-collapse text-sm">
            <thead>
                <tr>
                    <th className="border border-mist px-2 py-1 text-left">序号</th>
                    <th className="border border-mist px-2 py-1 text-left">文件名</th>
                    <th className="border border-mist px-2 py-1 text-left">大小</th>
                    <th className="border border-mist px-2 py-1 text-left">时间</th>
                    {onDelete && <th className="border border-mist px-2 py-1 text-left">操作</th>}
                </tr>
            </thead>
            <tbody>
                {files.map((f) => (
                    <tr key={f.seq}>
                        <td className="border border-mist px-2 py-1">{f.seq}</td>
                        <td className="border border-mist px-2 py-1">
                            <a className="text-blue underline" href={`/file/${credential}/${f.seq}`}>
                                {f.name}
                            </a>
                        </td>
                        <td className="border border-mist px-2 py-1">{fmtBytes(f.size)}</td>
                        <td className="border border-mist px-2 py-1">
                            {new Date(f.createdAt).toLocaleString("zh-CN")}
                        </td>
                        {onDelete && (
                            <td className="border border-mist px-2 py-1">
                                <button
                                    type="button"
                                    onClick={() => onDelete(f.seq)}
                                    disabled={busy}
                                    className="cursor-pointer border border-mist px-2 py-0.5 disabled:cursor-default disabled:text-smoke"
                                >
                                    删除
                                </button>
                            </td>
                        )}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
