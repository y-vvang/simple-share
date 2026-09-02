export interface HardcodePayload {
    name: string;
    mime: string;
    dataB64: string;
    size: number;
}

const b64url = (b64: string) => b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

const b64std = (url: string) => {
    const b64 = url.replace(/-/g, "+").replace(/_/g, "/");
    return b64 + "=".repeat((4 - (b64.length % 4)) % 4);
};

// 分段转换，避免大文件时展开参数超出栈上限
function bytesToB64(bytes: Uint8Array): string {
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
        bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
}

function b64ToBytes(b64: string): Uint8Array {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
}

// 硬编码分享：{n: 文件名, m: 类型, d: base64 内容} 整体 base64url 编码后置于 /h# 之后
export function encodeHardcode(name: string, mime: string, dataB64: string): string {
    return b64url(bytesToB64(new TextEncoder().encode(JSON.stringify({ n: name, m: mime, d: dataB64 }))));
}

export function decodeHardcode(hash: string): HardcodePayload | null {
    if (!hash) return null;
    try {
        const { n, m, d } = JSON.parse(new TextDecoder().decode(b64ToBytes(b64std(hash)))) as Record<string, unknown>;
        if (typeof n !== "string" || typeof m !== "string" || typeof d !== "string") return null;
        const mime = /^[\w.+-]+\/[\w.+-]+$/.test(m) ? m : "application/octet-stream";
        // d 必须是合法 base64（atob 失败会抛出，走到 catch）
        const size = b64ToBytes(d).length;
        return { name: n.slice(0, 200), mime, dataB64: d, size };
    } catch {
        return null;
    }
}

// 文本类硬编码内容（text/* 预览用）
export function hardcodeText(dataB64: string): string {
    return new TextDecoder().decode(b64ToBytes(dataB64));
}
