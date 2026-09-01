"use client";

import { useMemo } from "react";
import qrcode from "qrcode-generator";

// 用 qrcode-generator 的模块矩阵手工拼 SVG：无 canvas 依赖，SSR/CSR 皆可
export default function QrCode({ text }: { text: string }) {
    const svg = useMemo(() => {
        try {
            const qr = qrcode(0, "M");
            qr.addData(text, "Byte");
            qr.make();
            const n = qr.getModuleCount();
            const quiet = 4;
            const total = n + quiet * 2;
            let cells = "";
            for (let y = 0; y < n; y++) {
                for (let x = 0; x < n; x++) {
                    if (qr.isDark(y, x)) {
                        cells += `<rect x="${x + quiet}" y="${y + quiet}" width="1" height="1"/>`;
                    }
                }
            }
            return (
                `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" ` +
                `width="180" height="180" shape-rendering="crispEdges">` +
                `<rect width="${total}" height="${total}" fill="#ffffff"/><g fill="#000000">${cells}</g></svg>`
            );
        } catch {
            return null;
        }
    }, [text]);

    if (!svg) return null;
    return (
        <div
            className="w-fit border border-mist bg-paper p-1"
            dangerouslySetInnerHTML={{ __html: svg }}
        />
    );
}
