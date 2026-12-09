import { NextRequest, NextResponse } from "next/server";
import {
    ADMIN_COOKIE_NAME,
    createAdminSessionToken,
    getAdminSession,
    isAdminAuthConfigured,
    verifyAdminCredentials,
} from "@/lib/admin-auth";
import { getSupabaseConfig } from "@/lib/supabase-admin";

export async function GET() {
    const session = await getAdminSession();
    const supabase = getSupabaseConfig();
    return NextResponse.json({
        authenticated: session.authenticated,
        username: session.username || null,
        adminConfigured: isAdminAuthConfigured(),
        supabaseConfigured: supabase.configured,
    });
}

export async function POST(req: NextRequest) {
    if (!isAdminAuthConfigured()) {
        return NextResponse.json(
            { error: "Admin login is not configured on the server. Set ADMIN_PASSWORD in environment variables." },
            { status: 503 }
        );
    }

    try {
        const body = await req.json();
        const username = typeof body?.username === "string" ? body.username : "admin";
        const password = typeof body?.password === "string" ? body.password : "";

        if (!verifyAdminCredentials(username, password)) {
            return NextResponse.json({ error: "Invalid admin username or password." }, { status: 401 });
        }

        const token = createAdminSessionToken(username.trim() || "admin");
        const res = NextResponse.json({ ok: true, username: username.trim() || "admin" });
        res.cookies.set(ADMIN_COOKIE_NAME, token, {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            path: "/",
            maxAge: 60 * 60 * 24 * 7,
        });
        return res;
    } catch {
        return NextResponse.json({ error: "Invalid login request." }, { status: 400 });
    }
}

export async function DELETE() {
    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 0,
    });
    return res;
}
