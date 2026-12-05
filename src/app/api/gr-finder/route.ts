import { NextRequest, NextResponse } from "next/server";

const getBackendUrl = () => {
    const raw = process.env.GR_RAG_API_URL?.trim().replace(/\/+$/, "") || "";
    if (!raw) return "";
    return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
};

export async function GET() {
    const backendUrl = getBackendUrl();
    if (!backendUrl) {
        return NextResponse.json(
            {
                configured: false,
                documents: [],
                message: "GR_RAG_API_URL is not configured yet.",
            },
            { status: 200 }
        );
    }

    try {
        const res = await fetch(`${backendUrl}/api/v1/documents`, {
            method: "GET",
            cache: "no-store",
            signal: AbortSignal.timeout(10000),
        });
        const data = await res.json();
        return NextResponse.json({ configured: true, ...data }, { status: res.status });
    } catch {
        return NextResponse.json(
            {
                configured: true,
                documents: [],
                error: "Unable to reach GR & Rule Finder backend service.",
            },
            { status: 502 }
        );
    }
}

export async function POST(req: NextRequest) {
    const backendUrl = getBackendUrl();
    if (!backendUrl) {
        return NextResponse.json(
            {
                configured: false,
                error: "GR & Rule Finder backend is not connected yet. Set GR_RAG_API_URL in your server environment variables.",
            },
            { status: 503 }
        );
    }

    try {
        const contentType = req.headers.get("content-type") || "";

        // Handle PDF file upload (Workflow B)
        if (contentType.includes("multipart/form-data")) {
            const incomingForm = await req.formData();
            const res = await fetch(`${backendUrl}/api/v1/user/upload-pdf`, {
                method: "POST",
                body: incomingForm,
                signal: AbortSignal.timeout(60000),
            });
            const data = await res.json();
            return NextResponse.json(data, { status: res.status });
        }

        const body = await req.json();
        const action = body?.action;

        if (action === "submit-url") {
            const url = typeof body?.url === "string" ? body.url.trim() : "";
            if (!url.startsWith("https://")) {
                return NextResponse.json(
                    { error: "Please provide a valid https:// PDF link." },
                    { status: 400 }
                );
            }
            const res = await fetch(`${backendUrl}/api/v1/user/submit-url`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    url,
                    title: body.title || undefined,
                    department: body.department || "General Administration",
                    category: body.category || "GR",
                }),
                signal: AbortSignal.timeout(60000),
            });
            const data = await res.json();
            return NextResponse.json(data, { status: res.status });
        }

        // Default action: Hybrid RAG Query (Workflow C)
        const queryText = typeof body?.query === "string" ? body.query.trim() : "";
        if (queryText.length < 3 || queryText.length > 500) {
            return NextResponse.json(
                { error: "Query must be between 3 and 500 characters." },
                { status: 400 }
            );
        }

        const res = await fetch(`${backendUrl}/api/v1/query`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                query: queryText,
                only_verified: Boolean(body.only_verified),
                document_id: typeof body?.document_id === "string" && body.document_id ? body.document_id : undefined,
            }),
            signal: AbortSignal.timeout(25000),
        });
        const data = await res.json();
        return NextResponse.json(data, { status: res.status });
    } catch {
        return NextResponse.json(
            { error: "Failed to communicate with GR & Rule Finder backend." },
            { status: 502 }
        );
    }
}
