import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const DEFAULT_RULES_BUCKET = "rules-pdfs";
export const MAX_ADMIN_PDF_BYTES = 50 * 1024 * 1024; // 50 MB (Supabase Free Tier max per file)

export function getSupabaseConfig() {
    const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
    const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
    const bucket = (process.env.SUPABASE_STORAGE_BUCKET || DEFAULT_RULES_BUCKET).trim();
    return {
        url,
        serviceRoleKey,
        bucket,
        configured: Boolean(url && serviceRoleKey),
    };
}

export function getSupabaseAdminClient(): SupabaseClient {
    const { url, serviceRoleKey, configured } = getSupabaseConfig();
    if (!configured) {
        throw new Error("Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
    }
    return createClient(url, serviceRoleKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
        },
    });
}
