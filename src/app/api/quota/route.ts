import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { constants } from "@/lib/constants";
import { db } from "@/lib/db";
import { credentialUsage } from "@/lib/db/schema";
import { parseCredential } from "@/lib/validate";

export async function GET(request: NextRequest) {
    const credential = parseCredential(request.nextUrl.searchParams.get("credential") ?? "");
    if (credential === null) return Response.json({ error: "无效凭证" }, { status: 400 });
    const [usage] = await db
        .select({ usedBytes: credentialUsage.usedBytes })
        .from(credentialUsage)
        .where(eq(credentialUsage.credential, credential));
    const cap = constants.upload.perCredentialMaxBytes;
    const used = usage?.usedBytes ?? 0;
    return Response.json({ credential, used, cap, remaining: Math.max(0, cap - used) });
}
