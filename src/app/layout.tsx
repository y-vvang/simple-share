import type { Metadata } from "next";
import Link from "next/link";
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
            <body className="flex min-h-full flex-col">
                <header className="mx-auto flex w-full max-w-3xl items-baseline gap-3 px-4 pb-4 pt-8">
                    <Link href="/" className="text-2xl font-bold">Simple Share</Link>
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
