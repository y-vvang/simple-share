"use client";

import { useRef } from "react";

// 多媒体在线预览：图片/视频/音频原生控件，支持全屏
export default function FilePreview({ mime, src }: { mime: string; src: string }) {
    const box = useRef<HTMLDivElement>(null);
    const isImage = mime.startsWith("image/");
    const isVideo = mime.startsWith("video/");
    const isAudio = mime.startsWith("audio/");

    return (
        <div className="flex flex-col gap-2">
            <div ref={box} className="flex justify-center">
                {isImage && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={src} alt="" className="max-h-[560px] max-w-full object-contain" />
                )}
                {isVideo && <video controls src={src} className="max-h-[560px] max-w-full" />}
                {isAudio && <audio controls src={src} className="w-full" />}
            </div>
            {!isAudio && (
                <button
                    type="button"
                    onClick={() => box.current?.requestFullscreen?.()}
                    className="cursor-pointer self-start border border-mist px-3 py-1"
                >
                    全屏
                </button>
            )}
        </div>
    );
}
