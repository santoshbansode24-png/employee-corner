import { NextResponse } from "next/server";
import { getSupabaseAdminClient, getSupabaseConfig } from "@/lib/supabase-admin";

export async function GET() {
    const config = getSupabaseConfig();
    if (!config.configured) {
        return NextResponse.json({
            configured: false,
            documents: [],
        });
    }

    try {
        const supabase = getSupabaseAdminClient();
        const { data, error } = await supabase
            .from("rule_documents")
            .select("id, title, category, gr_number, document_date, file_name, file_size, page_count, storage_path, pages_json, created_at")
            .order("created_at", { ascending: false });

        if (error) {
            return NextResponse.json({ configured: true, documents: [], error: error.message }, { status: 500 });
        }

        const documents = (data || []).map((row) => {
            const { data: urlData } = supabase.storage.from(config.bucket).getPublicUrl(row.storage_path);
            return {
                id: row.id,
                title: row.title,
                category: row.category,
                grNumber: row.gr_number,
                documentDate: row.document_date,
                fileName: row.file_name,
                fileSize: Number(row.file_size || 0),
                pageCount: Number(row.page_count || 1),
                publicUrl: urlData.publicUrl,
                pages: Array.isArray(row.pages_json) ? row.pages_json : [],
                createdAt: row.created_at,
            };
        });

        return NextResponse.json({ configured: true, documents });
    } catch {
        return NextResponse.json(
            { configured: true, documents: [], error: "Failed to load official documents." },
            { status: 500 }
        );
    }
}
