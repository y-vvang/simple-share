import HardcodePanel from "@/components/hardcode-panel";
import ListPanel from "@/components/list-panel";
import UploadPanel from "@/components/upload-panel";

export default function Home() {
    return (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4">
            <section className="border border-mist bg-paper">
                <h2 className="border-b border-mist px-4 py-2 font-bold">上传分享（存服务器）</h2>
                <div className="p-4">
                    <UploadPanel />
                </div>
            </section>
            <section className="border border-mist bg-paper">
                <h2 className="border-b border-mist px-4 py-2 font-bold">硬编码分享（Base64 链接）</h2>
                <div className="p-4">
                    <HardcodePanel />
                </div>
            </section>
            <section className="border border-mist bg-paper">
                <h2 className="border-b border-mist px-4 py-2 font-bold">列出文件</h2>
                <div className="p-4">
                    <ListPanel />
                </div>
            </section>
        </div>
    );
}
