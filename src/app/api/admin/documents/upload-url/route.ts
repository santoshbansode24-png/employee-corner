import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getSupabaseAdminClient, getSupabaseConfig, MAX_ADMIN_PDF_BYTES } from "@/lib/supabase-admin";

export async function POST(req: NextRequest) {
    const session = await getAdminSession();
    if (!session.authenticated) {
        return NextResponse.json({ error: "Unauthorized. Please log in as admin." }, { status: 401 });
    }

    const config = getSupabaseConfig();
    if (!config.configured) {
        return NextResponse.json(
            { error: "Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY." },
            { status: 503 }
        );
    }

    try {
        const body = await req.json();
        const fileName = typeof body?.fileName === "string" ? body.fileName.trim() : "";
        const fileSize = Number(body?.fileSize || 0);
        const contentType = typeof body?.contentType === "string" ? body.contentType : "";

        if (!fileName.toLowerCase().endsWith(".pdf") && contentType !== "application/pdf") {
            return NextResponse.json({ error: "Only PDF files are allowed." }, { status: 400 });
        }

        if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > MAX_ADMIN_PDF_BYTES) {
            return NextResponse.json(
                { error: "PDF file size must be between 1 byte and 50 MB." },
                { status: 400 }
            );
        }

        const safeName = fileName
            .replace(/[^a-zA-Z0-9._-]/g, "_")
            .replace(/_+/g, "_")
            .slice(-80);
        const storagePath = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safeName || "document.pdf"}`;

        const supabase = getSupabaseAdminClient();
        const { data, error } = await supabase.storage
            .from(config.bucket)
            .createSignedUploadUrl(storagePath);

        if (error || !data) {
            return NextResponse.json(
                { error: error?.message || "Failed to generate Supabase upload URL." },
                { status: 500 }
            );
        }

        return NextResponse.json({
            signedUrl: data.signedUrl,
            token: data.token,
            path: data.path,
            bucket: config.bucket,
        });
    } catch {
        return NextResponse.json({ error: "Invalid upload URL request." }, { status: 400 });
    }
}
