import { constants } from "./constants";

export function parseCredential(raw: string): number | null {
    if (!constants.format.N.test(raw)) return null;
    const n = Number(raw);
    if (n < constants.upload.credential.min || n > constants.upload.credential.max) return null;
    return n;
}

export function parseSeq(raw: string): number | null {
    if (!constants.format.N.test(raw)) return null;
    const n = Number(raw);
    if (n < 1 || n > 1_000_000_000) return null;
    return n;
}

export function sanitizeMime(raw: string | null): string {
    const mime = (raw ?? "").split(";")[0].trim().toLowerCase();
    return /^[\w.+-]+\/[\w.+-]+$/.test(mime) ? mime.slice(0, 100) : "application/octet-stream";
}

// 去掉控制字符，防止其进入数据库与响应头
export function sanitizeName(raw: string): string {
    const cleaned = [...raw]
        .filter((ch) => {
            const code = ch.codePointAt(0)!;
            return code >= 32 && code !== 127;
        })
        .join("");
    return cleaned.trim().slice(0, constants.upload.filenameMax) || "file";
}
