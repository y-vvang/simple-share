"use client";

import { useMemo, useSyncExternalStore } from "react";
import qrcode from "qrcode-generator";
import { constants } from "@/lib/constants";

const subscribe = () => () => {};

interface Built {
    // 每行模块明暗矩阵（不含静区）
    matrix: boolean[][];
    // 含静区的总模块数
    total: number;
    // 按 modulePx 像素定宽、可直接下载的 SVG 源码
    svg: string;
}

function build(text: string): Built | null {
    try {
        const qr = qrcode(0, "M");
        qr.addData(text, "Byte");
        qr.make();
        const n = qr.getModuleCount();
        const quiet = 4;
        const total = n + quiet * 2;
        const px = constants.qr.modulePx;
        const size = total * px;
        const matrix: boolean[][] = [];
        let cells = "";
        for (let y = 0; y < n; y++) {
            matrix[y] = [];
            for (let x = 0; x < n; x++) {
                const dark = qr.isDark(y, x);
                matrix[y][x] = dark;
                if (dark) {
                    cells += `<rect x="${(x + quiet) * px}" y="${(y + quiet) * px}" width="${px}" height="${px}"/>`;
                }
            }
        }
        const svg =
            `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" ` +
            `viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">` +
            `<rect width="${size}" height="${size}" fill="#ffffff"/><g fill="#000000">${cells}</g></svg>`;
        return { matrix, total, svg };
    } catch {
        return null;
    }
}

function download(href: string, name: string) {
    const a = document.createElement("a");
    a.href = href;
    a.download = name;
    a.click();
}

// 二维码卡片：展示 + PNG/SVG 下载。不传 text 时使用当前页面地址；suffix 追加在其后（如 "/raw"）。
export default function QrCard({ text, suffix }: { text?: string; suffix?: string }) {
    const href = useSyncExternalStore(
        subscribe,
        () => window.location.href,
        () => "",
    );
    const url = (text ?? href) + (suffix ?? "");

    const built = useMemo(() => (url ? build(url) : null), [url]);

    if (!url) return null;
    if (!built) {
        return <p className="text-sm text-gray">链接过长，不生成二维码</p>;
    }

    const downloadPng = () => {
        const px = constants.qr.modulePx;
        const size = built.total * px;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, size, size);
        ctx.fillStyle = "#000000";
        built.matrix.forEach((row, y) => {
            row.forEach((dark, x) => {
                if (dark) ctx.fillRect((x + 4) * px, (y + 4) * px, px, px);
            });
        });
        download(canvas.toDataURL("image/png"), "qrcode.png");
    };

    const downloadSvg = () => {
        const blob = new Blob([built.svg], { type: "image/svg+xml" });
        const url = URL.createObjectURL(blob);
        download(url, "qrcode.svg");
        URL.revokeObjectURL(url);
    };

    return (
        <div className="flex w-fit flex-col gap-2 border border-mist bg-paper p-2">
            <svg
                viewBox={`0 0 ${built.total} ${built.total}`}
                className="h-auto w-full max-w-[240px]"
                shapeRendering="crispEdges"
                role="img"
                aria-label="二维码"
            >
                <rect width={built.total} height={built.total} fill="#ffffff" />
                {built.matrix.map((row, y) =>
                    row.map((dark, x) =>
                        dark ? (
                            <rect key={`${x}-${y}`} x={x + 4} y={y + 4} width={1} height={1} fill="#000000" />
                        ) : null,
                    ),
                )}
            </svg>
            <div className="flex gap-2">
                <button
                    type="button"
                    onClick={downloadPng}
                    className="cursor-pointer border border-mist px-2 py-0.5 text-sm"
                >
                    PNG
                </button>
                <button
                    type="button"
                    onClick={downloadSvg}
                    className="cursor-pointer border border-mist px-2 py-0.5 text-sm"
                >
                    SVG
                </button>
            </div>
        </div>
    );
}
