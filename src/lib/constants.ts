export const constants = {
    upload: {
        // 凭证为正整数，此处配置其上限
        credential: { min: 1, max: 40 },
        // 每个凭证可上传的文件总大小上限（字节），由触发器维护的 used_bytes 强制
        perCredentialMaxBytes: 100 * 1024 * 1024,
        // 文件名最大长度
        filenameMax: 200,
        // 上传/下载的固定分块大小，文件永远按块流式处理，不整读入内存
        chunkBytes: 1024 * 1024,
    },
    hardcode: {
        // 硬编码（base64 链接）模式下单文件最大字节数，链接长度约为其 1.4 倍
        maxBytes: 1024 * 1024,
    },
    qr: {
        // 分享 URL 超过该长度时不生成二维码
        maxUrlLength: 1000,
        // 二维码每个模块的边长（像素），用于展示及导出 PNG/SVG
        modulePx: 4,
    },
    format: {
        N: /^\d+$/,
    },
} as const;
