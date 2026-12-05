"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
    BookOpenCheck,
    Search,
    Sparkles,
    FileText,
    ExternalLink,
    UploadCloud,
    Link2,
    CheckCircle2,
    AlertCircle,
    Zap,
    Loader2,
    X,
    Copy,
    Check,
} from "lucide-react";

interface Citation {
    document_title: string;
    page_number: number;
    source_url: string;
    department?: string;
    category?: string;
}

interface QueryResult {
    answer: string;
    citations: Citation[];
    cached?: boolean;
    cache_type?: string | null;
}

interface IndexedDocument {
    id: string;
    title: string;
    source_url: string | null;
    department: string;
    category: string;
    is_verified: boolean;
    page_count: number;
    upload_date: string;
}

const SAMPLE_QUESTIONS = [
    "रजा रोखीकरण (Leave Encashment) नियम काय आहेत?",
    "वैद्यकीय बिल प्रतिपूर्ती (Medical Reimbursement) मर्यादा किती?",
    "7th Pay Commission fixation rule on promotion",
    "अर्जित रजा (Earned Leave) जास्तीत जास्त किती साठवता येते?",
];

export default function GrRuleFinderPage() {
    const [query, setQuery] = useState("");
    const [onlyVerified, setOnlyVerified] = useState(false);
    const [isSearching, setIsSearching] = useState(false);
    const [result, setResult] = useState<QueryResult | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const [documents, setDocuments] = useState<IndexedDocument[]>([]);
    const [backendConfigured, setBackendConfigured] = useState<boolean>(true);
    const [copied, setCopied] = useState(false);

    // Crowd-sourced upload state (Workflow B)
    const [showSubmitPanel, setShowSubmitPanel] = useState(false);
    const [submitMode, setSubmitMode] = useState<"url" | "pdf">("url");
    const [docTitle, setDocTitle] = useState("");
    const [docUrl, setDocUrl] = useState("");
    const [pdfFile, setPdfFile] = useState<File | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitStatus, setSubmitStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);

    const fetchDocuments = async (signal?: AbortSignal) => {
        try {
            const res = await fetch("/api/gr-finder", { signal });
            const data = await res.json();
            setBackendConfigured(data.configured !== false);
            if (Array.isArray(data.documents)) {
                setDocuments(data.documents);
            }
        } catch {
            // Keep UI usable even if document list fails or aborts
        }
    };

    useEffect(() => {
        const controller = new AbortController();
        fetchDocuments(controller.signal);
        return () => controller.abort();
    }, []);

    const handleSearch = async (overrideQuery?: string) => {
        if (isSearching) return;
        const text = (overrideQuery ?? query).trim();
        if (text.length < 3) {
            setErrorMsg("Please enter at least 3 characters in Marathi or English.");
            return;
        }
        if (overrideQuery) setQuery(overrideQuery);

        setIsSearching(true);
        setErrorMsg(null);
        setResult(null);
        setCopied(false);

        try {
            const res = await fetch("/api/gr-finder", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "query",
                    query: text,
                    only_verified: onlyVerified,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                setErrorMsg(data.detail || data.error || "Search failed. Please try again.");
                return;
            }
            setResult(data);
        } catch {
            setErrorMsg("Network error while querying GR & Rule Finder.");
        } finally {
            setIsSearching(false);
        }
    };

    const handleSubmitDocument = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitStatus(null);
        setIsSubmitting(true);

        try {
            let res: Response;
            if (submitMode === "url") {
                res = await fetch("/api/gr-finder", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        action: "submit-url",
                        url: docUrl.trim(),
                        title: docTitle.trim() || undefined,
                    }),
                });
            } else {
                if (!pdfFile) {
                    setSubmitStatus({ type: "error", message: "Please select a PDF file." });
                    setIsSubmitting(false);
                    return;
                }
                const formData = new FormData();
                formData.append("file", pdfFile);
                formData.append("title", docTitle.trim() || pdfFile.name.replace(/\.pdf$/i, ""));
                res = await fetch("/api/gr-finder", {
                    method: "POST",
                    body: formData,
                });
            }

            const data = await res.json();
            if (!res.ok) {
                setSubmitStatus({
                    type: "error",
                    message: data.detail || data.error || "Could not index document.",
                });
                return;
            }

            setSubmitStatus({
                type: "success",
                message: data.message || "Document indexed and added to the knowledge base!",
            });
            setDocTitle("");
            setDocUrl("");
            setPdfFile(null);
            fetchDocuments();
        } catch {
            setSubmitStatus({ type: "error", message: "Upload failed due to a network error." });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50/60 py-4 sm:py-6 px-3 sm:px-6 lg:px-8 font-sans">
            <div className="max-w-5xl mx-auto space-y-5 animate-in slide-in-from-bottom-4 duration-500">

                {/* Header */}
                <div className="bg-white px-4 py-3.5 rounded-2xl shadow-sm border border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
                            <BookOpenCheck size={20} />
                        </div>
                        <div>
                            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                                GR &amp; Rule Finder
                            </h1>
                            <p className="text-xs text-slate-500 font-medium">
                                शासन निर्णय शोध — Search Maharashtra GRs &amp; Rulebooks in Marathi or English
                            </p>
                        </div>
                    </div>

                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowSubmitPanel((prev) => !prev)}
                        className="h-9 px-3 rounded-xl border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                        <UploadCloud size={15} />
                        {showSubmitPanel ? "Hide Upload" : "Add GR PDF / Link"}
                    </Button>
                </div>

                {/* Backend Not Configured Notice */}
                {!backendConfigured && (
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900">
                        <AlertCircle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                        <div>
                            <span className="font-bold">Backend Setup Pending:</span> Deploy the FastAPI service in{" "}
                            <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono">gr-rag-backend/</code> and set{" "}
                            <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono">GR_RAG_API_URL</code> to activate live GR search.
                        </div>
                    </div>
                )}

                {/* Search Box */}
                <Card className="border-indigo-200/80 shadow-sm rounded-2xl overflow-hidden bg-gradient-to-br from-white via-indigo-50/30 to-sky-50/40">
                    <CardContent className="p-4 sm:p-6 space-y-4">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                handleSearch();
                            }}
                            className="flex flex-col sm:flex-row gap-2.5"
                        >
                            <div className="relative flex-1">
                                <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-indigo-500" />
                                <Input
                                    type="text"
                                    placeholder="Ask in Marathi or English (e.g. रजा रोखीकरण नियम काय आहेत?)"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    className="pl-10 pr-9 bg-white border-indigo-200 focus-visible:ring-indigo-500 font-medium text-sm h-11 rounded-xl shadow-2xs"
                                />
                                {query && (
                                    <button
                                        type="button"
                                        onClick={() => setQuery("")}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                                        aria-label="Clear search query"
                                    >
                                        <X size={16} />
                                    </button>
                                )}
                            </div>
                            <Button
                                type="submit"
                                disabled={isSearching}
                                className="h-11 px-5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-bold text-sm shadow-sm cursor-pointer flex items-center justify-center gap-2 shrink-0"
                            >
                                {isSearching ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                                {isSearching ? "Searching..." : "Find Rule"}
                            </Button>
                        </form>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[11px] font-semibold text-slate-500">Try:</span>
                                {SAMPLE_QUESTIONS.map((sample) => (
                                    <button
                                        key={sample}
                                        type="button"
                                        onClick={() => handleSearch(sample)}
                                        className="text-[11px] font-semibold text-indigo-700 bg-white hover:bg-indigo-50 border border-indigo-200/80 px-2.5 py-1 rounded-full transition-colors cursor-pointer"
                                    >
                                        {sample}
                                    </button>
                                ))}
                            </div>

                            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={onlyVerified}
                                    onChange={(e) => setOnlyVerified(e.target.checked)}
                                    className="rounded border-slate-300 text-indigo-600"
                                />
                                Verified Official GRs only
                            </label>
                        </div>
                    </CardContent>
                </Card>

                {/* Error Message */}
                {errorMsg && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold flex items-center gap-2">
                        <AlertCircle size={17} className="text-rose-600 shrink-0" />
                        <span>{errorMsg}</span>
                    </div>
                )}

                {/* Grounded Answer + Citations */}
                {result && (
                    <Card className="border-emerald-200 shadow-sm rounded-2xl overflow-hidden bg-white">
                        <CardContent className="p-4 sm:p-6 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                                <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                                    <CheckCircle2 size={18} className="text-emerald-600" />
                                    Verified Answer
                                </div>
                                <div className="flex items-center gap-2">
                                    {result.cached && (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                                            <Zap size={12} />
                                            Instant Cache ({result.cache_type})
                                        </span>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            navigator.clipboard?.writeText(result.answer);
                                            setCopied(true);
                                            setTimeout(() => setCopied(false), 2000);
                                        }}
                                        className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg cursor-pointer transition-colors"
                                    >
                                        {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                                        {copied ? "Copied" : "Copy"}
                                    </button>
                                </div>
                            </div>

                            <div className="text-sm text-slate-800 whitespace-pre-line leading-relaxed font-medium">
                                {result.answer}
                            </div>

                            {result.citations && result.citations.length > 0 && (
                                <div className="pt-3 border-t border-slate-100 space-y-2">
                                    <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                                        Source Citations
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                        {result.citations.map((cit, idx) => {
                                            const pageLink = cit.source_url
                                                ? `${cit.source_url}#page=${cit.page_number}`
                                                : "";
                                            return (
                                                <div
                                                    key={`${cit.document_title}-${cit.page_number}-${idx}`}
                                                    className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3"
                                                >
                                                    <div className="min-w-0">
                                                        <div className="text-xs font-bold text-slate-900 truncate">
                                                            {cit.document_title}
                                                        </div>
                                                        <div className="text-[11px] font-semibold text-slate-500">
                                                            Page {cit.page_number}
                                                            {cit.department ? ` • ${cit.department}` : ""}
                                                        </div>
                                                    </div>
                                                    {pageLink && (
                                                        <a
                                                            href={pageLink}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-white hover:bg-indigo-50 border border-indigo-200 px-2.5 py-1.5 rounded-lg shrink-0"
                                                        >
                                                            Open PDF
                                                            <ExternalLink size={12} />
                                                        </a>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}

                {/* Crowd-Sourced Upload Panel (Workflow B) */}
                {showSubmitPanel && (
                    <Card className="border-slate-200 shadow-sm rounded-2xl bg-white">
                        <CardContent className="p-4 sm:p-5 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                                        Submit a New GR PDF or Official Link
                                    </h2>
                                    <p className="text-xs text-slate-500">
                                        Duplicate PDFs are detected automatically via SHA-256 hash so no extra cost is incurred.
                                    </p>
                                </div>
                                <div className="inline-flex bg-slate-100 p-1 rounded-xl">
                                    <button
                                        type="button"
                                        onClick={() => setSubmitMode("url")}
                                        className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                                            submitMode === "url" ? "bg-white text-indigo-700 shadow-2xs" : "text-slate-600"
                                        }`}
                                    >
                                        <Link2 size={13} className="inline mr-1" />
                                        PDF URL
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSubmitMode("pdf")}
                                        className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                                            submitMode === "pdf" ? "bg-white text-indigo-700 shadow-2xs" : "text-slate-600"
                                        }`}
                                    >
                                        <UploadCloud size={13} className="inline mr-1" />
                                        Upload PDF
                                    </button>
                                </div>
                            </div>

                            <form onSubmit={handleSubmitDocument} className="space-y-3">
                                <Input
                                    type="text"
                                    placeholder="Document Title (e.g. Medical Reimbursement GR 2024)"
                                    value={docTitle}
                                    onChange={(e) => setDocTitle(e.target.value)}
                                    className="bg-slate-50 border-slate-200 text-xs sm:text-sm h-10 rounded-xl"
                                />

                                {submitMode === "url" ? (
                                    <Input
                                        type="url"
                                        required
                                        placeholder="https://gr.maharashtra.gov.in/.../document.pdf"
                                        value={docUrl}
                                        onChange={(e) => setDocUrl(e.target.value)}
                                        className="bg-slate-50 border-slate-200 text-xs sm:text-sm h-10 rounded-xl"
                                    />
                                ) : (
                                    <Input
                                        type="file"
                                        accept="application/pdf"
                                        onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                                        className="bg-slate-50 border-slate-200 text-xs h-10 rounded-xl pt-2"
                                    />
                                )}

                                <Button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer"
                                >
                                    {isSubmitting ? "Indexing..." : "Index & Add to Knowledge Base"}
                                </Button>
                            </form>

                            {submitStatus && (
                                <div
                                    className={`text-xs font-semibold px-3 py-2 rounded-xl border ${
                                        submitStatus.type === "success"
                                            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                                            : "bg-rose-50 border-rose-200 text-rose-800"
                                    }`}
                                >
                                    {submitStatus.message}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}

                {/* Indexed Documents List */}
                {documents.length > 0 && (
                    <Card className="border-slate-200 shadow-sm rounded-2xl bg-white">
                        <CardContent className="p-4 sm:p-5 space-y-3">
                            <h2 className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
                                <FileText size={16} className="text-indigo-600" />
                                Recently Indexed GRs &amp; Reference Books ({documents.length})
                            </h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {documents.map((doc) => (
                                    <div
                                        key={doc.id}
                                        className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2"
                                    >
                                        <div className="min-w-0">
                                            <div className="text-xs font-bold text-slate-900 truncate">{doc.title}</div>
                                            <div className="text-[11px] text-slate-500 font-medium">
                                                {doc.page_count} pages • {doc.department}
                                            </div>
                                        </div>
                                        <span
                                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                                doc.is_verified
                                                    ? "bg-emerald-100 text-emerald-800"
                                                    : "bg-amber-100 text-amber-800"
                                            }`}
                                        >
                                            {doc.is_verified ? "Verified" : "Community"}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}
