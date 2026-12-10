"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
    ShieldCheck,
    UploadCloud,
    Trash2,
    LogOut,
    FileText,
    ExternalLink,
    Loader2,
    AlertCircle,
    CheckCircle2,
    ArrowLeft,
    Lock,
} from "lucide-react";
import {
    extractPdfTextByPage,
    formatFileSize,
    MAX_PDF_SIZE_BYTES,
} from "@/lib/pdf-tools";

interface AdminDocument {
    id: string;
    title: string;
    category: string;
    grNumber?: string | null;
    documentDate?: string | null;
    fileName: string;
    fileSize: number;
    pageCount: number;
    publicUrl: string;
    createdAt: string;
}

const CATEGORIES = [
    "General GR",
    "Pay Commission",
    "Pension",
    "Medical",
    "Leave & LTC",
    "Promotion & Increment",
    "Tax & Deductions",
    "Other",
];

export default function AdminPortalPage() {
    const [checkingSession, setCheckingSession] = useState(true);
    const [authenticated, setAuthenticated] = useState(false);
    const [adminConfigured, setAdminConfigured] = useState(true);
    const [supabaseConfigured, setSupabaseConfigured] = useState(true);

    // Login state
    const [username, setUsername] = useState("admin");
    const [password, setPassword] = useState("");
    const [loggingIn, setLoggingIn] = useState(false);
    const [authError, setAuthError] = useState<string | null>(null);

    // Upload form state
    const [title, setTitle] = useState("");
    const [category, setCategory] = useState("General GR");
    const [grNumber, setGrNumber] = useState("");
    const [documentDate, setDocumentDate] = useState("");
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [uploadStage, setUploadStage] = useState("");
    const [uploadMessage, setUploadMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Documents list
    const [documents, setDocuments] = useState<AdminDocument[]>([]);
    const [loadingDocs, setLoadingDocs] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const checkSession = async () => {
        setCheckingSession(true);
        try {
            const res = await fetch("/api/admin/auth", { cache: "no-store" });
            const data = await res.json();
            setAuthenticated(Boolean(data.authenticated));
            setAdminConfigured(Boolean(data.adminConfigured));
            setSupabaseConfigured(Boolean(data.supabaseConfigured));
            if (data.authenticated) {
                loadDocuments();
            }
        } catch {
            setAuthError("Unable to verify admin session.");
        } finally {
            setCheckingSession(false);
        }
    };

    const loadDocuments = async () => {
        setLoadingDocs(true);
        try {
            const res = await fetch("/api/rules", { cache: "no-store" });
            const data = await res.json();
            if (Array.isArray(data.documents)) {
                setDocuments(data.documents);
            }
        } catch {
            // ignore
        } finally {
            setLoadingDocs(false);
        }
    };

    useEffect(() => {
        checkSession();
    }, []);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoggingIn(true);
        setAuthError(null);
        try {
            const res = await fetch("/api/admin/auth", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password }),
            });
            const data = await res.json();
            if (!res.ok) {
                setAuthError(data.error || "Invalid credentials.");
                return;
            }
            setAuthenticated(true);
            setPassword("");
            loadDocuments();
        } catch {
            setAuthError("Network error while logging in.");
        } finally {
            setLoggingIn(false);
        }
    };

    const handleLogout = async () => {
        await fetch("/api/admin/auth", { method: "DELETE" });
        setAuthenticated(false);
        setDocuments([]);
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        setUploadMessage(null);
        if (!file) {
            setSelectedFile(null);
            return;
        }
        if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
            setUploadMessage({ type: "error", text: "Please select a valid PDF file." });
            e.target.value = "";
            return;
        }
        if (file.size > MAX_PDF_SIZE_BYTES) {
            setUploadMessage({
                type: "error",
                text: `File size (${formatFileSize(file.size)}) exceeds the 50 MB Free Tier limit.`,
            });
            e.target.value = "";
            return;
        }
        setSelectedFile(file);
        if (!title.trim()) {
            setTitle(file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " "));
        }
    };

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedFile) {
            setUploadMessage({ type: "error", text: "Please choose a PDF file first." });
            return;
        }
        if (!title.trim()) {
            setUploadMessage({ type: "error", text: "Please enter a document title." });
            return;
        }

        setUploading(true);
        setUploadMessage(null);

        try {
            setUploadStage("Extracting PDF text for search...");
            let pageCount = 1;
            let pages: { pageNumber: number; text: string }[] = [];
            try {
                const buffer = await selectedFile.arrayBuffer();
                const extracted = await extractPdfTextByPage(buffer, (cur, total) => {
                    setUploadStage(`Extracting text: page ${cur} of ${total}...`);
                });
                pageCount = extracted.pageCount;
                pages = extracted.pages;
            } catch {
                setUploadStage("Text indexing skipped for this PDF; continuing upload...");
            }

            setUploadStage("Requesting secure upload link...");
            const signRes = await fetch("/api/admin/documents/upload-url", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    fileName: selectedFile.name,
                    fileSize: selectedFile.size,
                    contentType: "application/pdf",
                }),
            });
            const signData = await signRes.json();
            if (!signRes.ok || !signData.signedUrl) {
                throw new Error(signData.error || "Failed to prepare upload URL.");
            }

            setUploadStage(`Uploading ${formatFileSize(selectedFile.size)} to Supabase Storage...`);
            const uploadFormData = new FormData();
            uploadFormData.append("cacheControl", "3600");
            uploadFormData.append("", selectedFile);

            const putRes = await fetch(signData.signedUrl, {
                method: "PUT",
                headers: {
                    "x-upsert": "true",
                },
                body: uploadFormData,
            });

            if (!putRes.ok) {
                const errText = await putRes.text().catch(() => "");
                throw new Error(
                    `Supabase Storage upload failed (${putRes.status})${errText ? `: ${errText}` : ". Check bucket & SQL setup."}`
                );
            }

            setUploadStage("Saving document index to database...");
            const saveRes = await fetch("/api/admin/documents", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: title.trim(),
                    category,
                    grNumber: grNumber.trim() || null,
                    documentDate: documentDate.trim() || null,
                    fileName: selectedFile.name,
                    fileSize: selectedFile.size,
                    pageCount,
                    storagePath: signData.path,
                    pages,
                }),
            });
            const saveData = await saveRes.json();
            if (!saveRes.ok) {
                throw new Error(saveData.error || "Failed to save document metadata.");
            }

            setUploadMessage({
                type: "success",
                text: `"${title.trim()}" (${pageCount} pages) uploaded and published for all users!`,
            });
            setTitle("");
            setGrNumber("");
            setDocumentDate("");
            setSelectedFile(null);
            if (fileInputRef.current) fileInputRef.current.value = "";
            loadDocuments();
        } catch (err) {
            setUploadMessage({
                type: "error",
                text: err instanceof Error ? err.message : "Upload failed.",
            });
        } finally {
            setUploading(false);
            setUploadStage("");
        }
    };

    const handleDelete = async (id: string, docTitle: string) => {
        if (!confirm(`Delete "${docTitle}" from public library?`)) return;
        setDeletingId(id);
        try {
            const res = await fetch(`/api/admin/documents?id=${encodeURIComponent(id)}`, {
                method: "DELETE",
            });
            if (res.ok) {
                setDocuments((prev) => prev.filter((d) => d.id !== id));
            }
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 py-8 px-4">
            <div className="max-w-4xl mx-auto space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                            <ShieldCheck className="w-6 h-6" />
                        </div>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                                Admin Document Manager
                            </h1>
                            <p className="text-xs sm:text-sm text-slate-500">
                                Upload official Rules & GR PDFs (up to 50 MB) to Supabase for all users
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Link href="/gr-finder">
                            <Button variant="outline" size="sm" className="gap-1.5">
                                <ArrowLeft className="w-4 h-4" />
                                Back to Finder
                            </Button>
                        </Link>
                        {authenticated && (
                            <Button variant="destructive" size="sm" onClick={handleLogout} className="gap-1.5">
                                <LogOut className="w-4 h-4" />
                                Logout
                            </Button>
                        )}
                    </div>
                </div>

                {(!adminConfigured || !supabaseConfigured) && (
                    <Card className="border-amber-300 bg-amber-50">
                        <CardContent className="p-4 text-sm text-amber-900 space-y-1.5">
                            <div className="font-semibold flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 text-amber-700" />
                                Server Configuration Needed
                            </div>
                            {!adminConfigured && (
                                <p>
                                    • Set <code>ADMIN_PASSWORD</code> (and optional <code>ADMIN_USERNAME</code>) in your Railway / <code>.env.local</code> environment variables.
                                </p>
                            )}
                            {!supabaseConfigured && (
                                <p>
                                    • Set <code>SUPABASE_URL</code> and <code>SUPABASE_SERVICE_ROLE_KEY</code> after running <code>supabase-setup.sql</code> in your Supabase project.
                                </p>
                            )}
                        </CardContent>
                    </Card>
                )}

                {checkingSession ? (
                    <Card>
                        <CardContent className="p-10 flex items-center justify-center gap-2 text-slate-500">
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Checking admin session...
                        </CardContent>
                    </Card>
                ) : !authenticated ? (
                    <Card className="max-w-md mx-auto shadow-sm">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-lg">
                                <Lock className="w-5 h-5 text-indigo-600" />
                                Admin Login
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleLogin} className="space-y-4">
                                <div>
                                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                                        Username
                                    </label>
                                    <Input
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        placeholder="admin"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                                        Password
                                    </label>
                                    <Input
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="Enter admin password"
                                        required
                                    />
                                </div>
                                {authError && (
                                    <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-md p-2.5 flex items-center gap-2">
                                        <AlertCircle className="w-4 h-4 shrink-0" />
                                        {authError}
                                    </div>
                                )}
                                <Button type="submit" className="w-full" disabled={loggingIn || !adminConfigured}>
                                    {loggingIn ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            Signing in...
                                        </>
                                    ) : (
                                        "Sign In as Admin"
                                    )}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        {/* Upload Form */}
                        <Card className="shadow-sm">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-lg">
                                    <UploadCloud className="w-5 h-5 text-indigo-600" />
                                    Upload Official Rule / GR PDF (Max 50 MB)
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleUpload} className="space-y-4">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="sm:col-span-2">
                                            <label className="text-xs font-semibold text-slate-700 block mb-1">
                                                Document Title *
                                            </label>
                                            <Input
                                                value={title}
                                                onChange={(e) => setTitle(e.target.value)}
                                                placeholder="e.g., 7th Pay Commission HRA & TA Revised Rates GR"
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-slate-700 block mb-1">
                                                Category
                                            </label>
                                            <select
                                                value={category}
                                                onChange={(e) => setCategory(e.target.value)}
                                                className="w-full h-9 rounded-md border border-slate-200 bg-white px-3 text-sm"
                                            >
                                                {CATEGORIES.map((c) => (
                                                    <option key={c} value={c}>
                                                        {c}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-slate-700 block mb-1">
                                                GR / Rule Number (Optional)
                                            </label>
                                            <Input
                                                value={grNumber}
                                                onChange={(e) => setGrNumber(e.target.value)}
                                                placeholder="e.g., GR-2024/CR-45"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-slate-700 block mb-1">
                                                Document Date (Optional)
                                            </label>
                                            <Input
                                                type="date"
                                                value={documentDate}
                                                onChange={(e) => setDocumentDate(e.target.value)}
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-slate-700 block mb-1">
                                                PDF File (Up to 50 MB) *
                                            </label>
                                            <Input
                                                ref={fileInputRef}
                                                type="file"
                                                accept="application/pdf,.pdf"
                                                onChange={handleFileSelect}
                                                required
                                            />
                                            {selectedFile && (
                                                <p className="text-[11px] text-slate-500 mt-1">
                                                    Selected: {selectedFile.name} ({formatFileSize(selectedFile.size)})
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {uploadStage && (
                                        <div className="text-xs text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-md p-2.5 flex items-center gap-2">
                                            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                                            {uploadStage}
                                        </div>
                                    )}

                                    {uploadMessage && (
                                        <div
                                            className={`text-xs rounded-md p-2.5 flex items-center gap-2 border ${
                                                uploadMessage.type === "success"
                                                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                                                    : "bg-red-50 border-red-200 text-red-700"
                                            }`}
                                        >
                                            {uploadMessage.type === "success" ? (
                                                <CheckCircle2 className="w-4 h-4 shrink-0" />
                                            ) : (
                                                <AlertCircle className="w-4 h-4 shrink-0" />
                                            )}
                                            {uploadMessage.text}
                                        </div>
                                    )}

                                    <Button type="submit" disabled={uploading || !supabaseConfigured} className="gap-2">
                                        {uploading ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                Processing & Uploading...
                                            </>
                                        ) : (
                                            <>
                                                <UploadCloud className="w-4 h-4" />
                                                Publish PDF to All Users
                                            </>
                                        )}
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>

                        {/* Published List */}
                        <Card className="shadow-sm">
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center justify-between">
                                    <span>Published Official Documents ({documents.length})</span>
                                    {loadingDocs && <Loader2 className="w-4 h-4 animate-spin text-slate-400" />}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {documents.length === 0 ? (
                                    <p className="text-sm text-slate-500 py-4 text-center">
                                        No official PDFs uploaded yet.
                                    </p>
                                ) : (
                                    <div className="divide-y divide-slate-100">
                                        {documents.map((doc) => (
                                            <div
                                                key={doc.id}
                                                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                            >
                                                <div className="space-y-1">
                                                    <div className="font-semibold text-sm text-slate-900 flex items-center gap-2">
                                                        <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                                                        {doc.title}
                                                    </div>
                                                    <div className="text-xs text-slate-500 flex flex-wrap gap-x-3 gap-y-1">
                                                        <span className="bg-slate-100 px-2 py-0.5 rounded font-medium text-slate-700">
                                                            {doc.category}
                                                        </span>
                                                        {doc.grNumber && <span>GR: {doc.grNumber}</span>}
                                                        {doc.documentDate && <span>Date: {doc.documentDate}</span>}
                                                        <span>{doc.pageCount} pages</span>
                                                        <span>{formatFileSize(doc.fileSize)}</span>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2 shrink-0">
                                                    <a
                                                        href={doc.publicUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                    >
                                                        <Button variant="outline" size="sm" className="gap-1">
                                                            <ExternalLink className="w-3.5 h-3.5" />
                                                            View
                                                        </Button>
                                                    </a>
                                                    <Button
                                                        variant="destructive"
                                                        size="sm"
                                                        disabled={deletingId === doc.id}
                                                        onClick={() => handleDelete(doc.id, doc.title)}
                                                        className="gap-1"
                                                    >
                                                        {deletingId === doc.id ? (
                                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                        ) : (
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        )}
                                                        Delete
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </>
                )}
            </div>
        </div>
    );
}
