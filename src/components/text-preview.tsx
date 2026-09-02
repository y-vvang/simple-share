"use client";

import { useEffect, useState } from "react";

// text/* 文件的纯文本预览：客户端拉取原始字节并以等宽字体展示
export default function TextPreview({ src }: { src: string }) {
    const [text, setText] = useState<string | null>(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        let alive = true;
        fetch(src)
            .then(async (res) => {
                if (!res.ok) throw new Error("bad status");
                const body = await res.text();
                if (alive) setText(body);
            })
            .catch(() => {
                if (alive) setError(true);
            });
        return () => {
            alive = false;
        };
    }, [src]);

    if (error) return <p className="text-sm text-gray">文本加载失败</p>;
    if (text === null) return <p className="text-sm text-gray">文本加载中…</p>;
    return (
        <pre className="max-h-[560px] overflow-auto whitespace-pre-wrap border border-mist bg-paper p-3 font-mono text-sm">
            {text}
        </pre>
    );
}
