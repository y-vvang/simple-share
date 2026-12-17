import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import "./globals.css";

export const metadata: Metadata = {
    title: {
        default: "Simple Share",
        template: "%s · Simple Share",
    },
    description: "极简文件分享：上云或硬编码 Base64 链接",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="zh-CN" className="h-full antialiased">
            <head>
                <link rel="icon" type="image/png" href="/icons/favicon-96x96.png" sizes="96x96" />
                <link rel="icon" type="image/svg+xml" href="/icon.svg" />
                <link rel="shortcut icon" href="/icons/favicon.ico" />
                <link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon.png" />
                <link rel="manifest" href="/manifest.json" />
            </head>
            <body className="flex min-h-full flex-col">
                <header className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 pb-4 pt-8">
                    <Link href="/" className="flex flex-row items-center space-x-2 text-2xl font-bold">
                        <Image src="/icons/icon.png" alt="" width={50} height={50} />
                        <span>Simple Share</span>
                    </Link>
                    <span className="text-sm text-gray">极简文件分享</span>
                </header>
                <main className="flex-1">{children}</main>
                <footer className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-6 text-sm text-gray">
                    <span>Simple Share</span>
                    <Link href="/admin" className="text-blue hover:underline">
                        管理
                    </Link>
                </footer>
            </body>
        </html>
    );
}
