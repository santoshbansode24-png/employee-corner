import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getSupabaseAdminClient, getSupabaseConfig, MAX_ADMIN_PDF_BYTES } from "@/lib/supabase-admin";

interface IncomingPage {
    pageNumber: number;
    text: string;
}

export async function POST(req: NextRequest) {
    const session = await getAdminSession();
    if (!session.authenticated) {
        return NextResponse.json({ error: "Unauthorized. Please log in as admin." }, { status: 401 });
    }

    const config = getSupabaseConfig();
    if (!config.configured) {
        return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
    }

    try {
        const body = await req.json();
        const title = typeof body?.title === "string" ? body.title.trim() : "";
        const category = typeof body?.category === "string" ? body.category.trim() : "General GR";
        const grNumber = typeof body?.grNumber === "string" ? body.grNumber.trim() : null;
        const documentDate = typeof body?.documentDate === "string" ? body.documentDate.trim() : null;
        const fileName = typeof body?.fileName === "string" ? body.fileName.trim() : "";
        const fileSize = Number(body?.fileSize || 0);
        const pageCount = Math.max(1, Number(body?.pageCount || 1));
        const storagePath = typeof body?.storagePath === "string" ? body.storagePath.trim() : "";
        const rawPages = Array.isArray(body?.pages) ? (body.pages as IncomingPage[]) : [];

        if (!title || !fileName || !storagePath) {
            return NextResponse.json({ error: "Title, fileName, and storagePath are required." }, { status: 400 });
        }

        if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > MAX_ADMIN_PDF_BYTES) {
            return NextResponse.json({ error: "PDF size exceeds the 50 MB limit." }, { status: 400 });
        }

        const sanitizedPages = rawPages
            .filter((p) => p && typeof p.pageNumber === "number" && typeof p.text === "string")
            .map((p) => ({
                pageNumber: p.pageNumber,
                text: p.text.trim(),
            }));

        const supabase = getSupabaseAdminClient();
        const { data, error } = await supabase
            .from("rule_documents")
            .insert({
                title,
                category: category || "General GR",
                gr_number: grNumber || null,
                document_date: documentDate || null,
                file_name: fileName,
                file_size: fileSize,
                page_count: pageCount,
                storage_path: storagePath,
                pages_json: sanitizedPages,
            })
            .select("id, title, category, gr_number, document_date, file_name, file_size, page_count, storage_path, created_at")
            .single();

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ document: data }, { status: 201 });
    } catch {
        return NextResponse.json({ error: "Failed to save document metadata." }, { status: 400 });
    }
}

export async function DELETE(req: NextRequest) {
    const session = await getAdminSession();
    if (!session.authenticated) {
        return NextResponse.json({ error: "Unauthorized. Please log in as admin." }, { status: 401 });
    }

    const config = getSupabaseConfig();
    if (!config.configured) {
        return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
    }

    try {
        const id = req.nextUrl.searchParams.get("id")?.trim();
        if (!id) {
            return NextResponse.json({ error: "Document id is required." }, { status: 400 });
        }

        const supabase = getSupabaseAdminClient();
        const { data: existing, error: fetchError } = await supabase
            .from("rule_documents")
            .select("id, storage_path")
            .eq("id", id)
            .single();

        if (fetchError || !existing) {
            return NextResponse.json({ error: "Document not found." }, { status: 404 });
        }

        if (existing.storage_path) {
            await supabase.storage.from(config.bucket).remove([existing.storage_path]);
        }

        const { error: deleteError } = await supabase.from("rule_documents").delete().eq("id", id);
        if (deleteError) {
            return NextResponse.json({ error: deleteError.message }, { status: 500 });
        }

        return NextResponse.json({ ok: true });
    } catch {
        return NextResponse.json({ error: "Failed to delete document." }, { status: 500 });
    }
}
