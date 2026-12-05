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
    Globe,
    Library,
    FileUp,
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
    const [activeSection, setActiveSection] = useState<"search" | "upload" | "library">("search");

    const [query, setQuery] = useState("");
    const [onlyVerified, setOnlyVerified] = useState(false);
    const [isSearching, setIsSearching] = useState(false);
    const [result, setResult] = useState<QueryResult | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const [documents, setDocuments] = useState<IndexedDocument[]>([]);
    const [backendConfigured, setBackendConfigured] = useState<boolean>(true);
    const [copied, setCopied] = useState(false);

    // Upload / Link state (PDF File, Website Link, Google Drive Link)
    const [submitMode, setSubmitMode] = useState<"pdf" | "link">("pdf");
    const [docTitle, setDocTitle] = useState("");
    const [docUrl, setDocUrl] = useState("");
    const [docDepartment, setDocDepartment] = useState("General Administration");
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
            if (submitMode === "link") {
                res = await fetch("/api/gr-finder", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        action: "submit-url",
                        url: docUrl.trim(),
                        title: docTitle.trim() || undefined,
                        department: docDepartment.trim() || "General Administration",
                    }),
                });
            } else {
                if (!pdfFile) {
                    setSubmitStatus({ type: "error", message: "Please choose a PDF file from your device." });
                    setIsSubmitting(false);
                    return;
                }
                const formData = new FormData();
                formData.append("file", pdfFile);
                formData.append("title", docTitle.trim() || pdfFile.name.replace(/\.pdf$/i, ""));
                formData.append("department", docDepartment.trim() || "General Administration");
                if (docUrl.trim()) {
                    formData.append("source_url", docUrl.trim());
                }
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
                message: data.message || "Document indexed and ready to search!",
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

    const buildCitationUrl = (url: string, pageNumber: number) => {
        if (!url) return "";
        if (url.toLowerCase().includes(".pdf") && !url.includes("#")) {
            return `${url}#page=${pageNumber}`;
        }
        return url;
    };

    return (
        <div className="min-h-screen bg-slate-50/60 py-4 sm:py-6 px-3 sm:px-6 lg:px-8 font-sans">
            <div className="max-w-5xl mx-auto space-y-4 sm:space-y-5 animate-in slide-in-from-bottom-4 duration-500">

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
                                शासन निर्णय शोध — Search &amp; Index Maharashtra GR PDFs, Websites &amp; Drive Links
                            </p>
                        </div>
                    </div>
                </div>

                {/* Clear 3-Tab Switcher (Search | Upload PDF/Link | Library) */}
                <div className="bg-white p-1.5 rounded-2xl shadow-sm border border-slate-200/80 grid grid-cols-3 gap-1.5">
                    <button
                        type="button"
                        onClick={() => setActiveSection("search")}
                        className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                            activeSection === "search"
                                ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-sm"
                                : "text-slate-600 hover:bg-slate-100"
                        }`}
                    >
                        <Search size={15} />
                        <span>Search Rules</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveSection("upload")}
                        className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                            activeSection === "upload"
                                ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm"
                                : "text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                        }`}
                    >
                        <UploadCloud size={15} />
                        <span>Add PDF / Link</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveSection("library")}
                        className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                            activeSection === "library"
                                ? "bg-slate-900 text-white shadow-sm"
                                : "text-slate-600 hover:bg-slate-100"
                        }`}
                    >
                        <Library size={15} />
                        <span>Library ({documents.length})</span>
                    </button>
                </div>

                {/* Backend Not Configured Notice */}
                {!backendConfigured && (
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900">
                        <AlertCircle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                        <div>
                            <span className="font-bold">Backend Setup Pending:</span> Set{" "}
                            <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono">GR_RAG_API_URL</code> in your server environment variables to activate live GR search.
                        </div>
                    </div>
                )}

                {/* TAB 1: SEARCH RULES */}
                {activeSection === "search" && (
                    <div className="space-y-4">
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
                                        Official .gov.in GRs only
                                    </label>
                                </div>
                            </CardContent>
                        </Card>

                        {documents.length === 0 && (
                            <div className="bg-blue-50/80 border border-blue-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="text-xs sm:text-sm text-blue-950 font-semibold">
                                    No GR PDFs or links are indexed yet. Add your first PDF, Google Drive link, or website URL to start searching!
                                </div>
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => setActiveSection("upload")}
                                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl h-9 px-4 shrink-0 cursor-pointer"
                                >
                                    + Add PDF / Link Now
                                </Button>
                            </div>
                        )}

                        {errorMsg && (
                            <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold flex items-center gap-2">
                                <AlertCircle size={17} className="text-rose-600 shrink-0" />
                                <span>{errorMsg}</span>
                            </div>
                        )}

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
                                        <div className="pt-3 border-t border-slate-100 space-y-2.5">
                                            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                                                Source Documents, Page Numbers &amp; Links
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                {result.citations.map((cit, idx) => {
                                                    const href = buildCitationUrl(cit.source_url, cit.page_number);
                                                    return (
                                                        <div
                                                            key={`${cit.document_title}-${cit.page_number}-${idx}`}
                                                            className="p-3.5 rounded-xl bg-gradient-to-br from-slate-50 to-indigo-50/40 border border-slate-200 flex items-center justify-between gap-3"
                                                        >
                                                            <div className="min-w-0 space-y-1">
                                                                <div className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                                                                    {cit.document_title}
                                                                </div>
                                                                <div className="flex flex-wrap items-center gap-1.5">
                                                                    <span className="text-[11px] font-extrabold text-indigo-800 bg-indigo-100 px-2 py-0.5 rounded-full">
                                                                        Page No. {cit.page_number}
                                                                    </span>
                                                                    {cit.department && (
                                                                        <span className="text-[11px] font-semibold text-slate-500 truncate">
                                                                            {cit.department}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            {href ? (
                                                                <a
                                                                    href={href}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-2 rounded-xl shrink-0 shadow-2xs"
                                                                >
                                                                    Open Source
                                                                    <ExternalLink size={13} />
                                                                </a>
                                                            ) : (
                                                                <span className="text-[11px] font-bold text-slate-500 bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg shrink-0">
                                                                    Uploaded PDF
                                                                </span>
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
                    </div>
                )}

                {/* TAB 2: UPLOAD PDF / GOOGLE DRIVE / WEBSITE LINK */}
                {activeSection === "upload" && (
                    <Card className="border-emerald-200/80 shadow-sm rounded-2xl bg-white">
                        <CardContent className="p-4 sm:p-6 space-y-5">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                                        Add GR PDF, Google Drive Link, or Website URL
                                    </h2>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Upload a PDF from your device or paste any official PDF, Google Drive, or GR webpage link.
                                    </p>
                                </div>

                                <div className="inline-flex bg-slate-100 p-1 rounded-xl shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setSubmitMode("pdf")}
                                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                                            submitMode === "pdf" ? "bg-white text-emerald-700 shadow-2xs" : "text-slate-600"
                                        }`}
                                    >
                                        <FileUp size={14} />
                                        Upload PDF File
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSubmitMode("link")}
                                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                                            submitMode === "link" ? "bg-white text-indigo-700 shadow-2xs" : "text-slate-600"
                                        }`}
                                    >
                                        <Globe size={14} />
                                        Website / Drive Link
                                    </button>
                                </div>
                            </div>

                            <form onSubmit={handleSubmitDocument} className="space-y-3.5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-slate-700">Document / GR Title</label>
                                        <Input
                                            type="text"
                                            placeholder="e.g. MCSR Pension & Commutation Rules"
                                            value={docTitle}
                                            onChange={(e) => setDocTitle(e.target.value)}
                                            className="bg-slate-50 border-slate-200 text-xs sm:text-sm h-10 rounded-xl"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-slate-700">Department / Category</label>
                                        <Input
                                            type="text"
                                            placeholder="e.g. Finance Department"
                                            value={docDepartment}
                                            onChange={(e) => setDocDepartment(e.target.value)}
                                            className="bg-slate-50 border-slate-200 text-xs sm:text-sm h-10 rounded-xl"
                                        />
                                    </div>
                                </div>

                                {submitMode === "pdf" ? (
                                    <div className="space-y-3">
                                        <label className="block border-2 border-dashed border-emerald-300 bg-emerald-50/40 hover:bg-emerald-50/70 transition-colors rounded-2xl p-5 text-center cursor-pointer">
                                            <UploadCloud size={26} className="mx-auto text-emerald-600 mb-1.5" />
                                            <div className="text-xs sm:text-sm font-bold text-slate-800">
                                                {pdfFile ? pdfFile.name : "Tap to choose a PDF file from your device (Max 15 MB)"}
                                            </div>
                                            <div className="text-[11px] text-slate-500 mt-0.5">
                                                Supports Marathi &amp; English PDFs (including scanned PDFs via OCR)
                                            </div>
                                            <input
                                                type="file"
                                                accept="application/pdf"
                                                onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                                                className="hidden"
                                            />
                                        </label>

                                        <div className="space-y-1">
                                            <label className="text-xs font-bold text-slate-600">
                                                Optional Source / Drive Link (shown in citations)
                                            </label>
                                            <Input
                                                type="url"
                                                placeholder="https://gr.maharashtra.gov.in/... or Google Drive link (optional)"
                                                value={docUrl}
                                                onChange={(e) => setDocUrl(e.target.value)}
                                                className="bg-slate-50 border-slate-200 text-xs sm:text-sm h-10 rounded-xl"
                                            />
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                                            <Link2 size={13} className="text-indigo-600" />
                                            Official PDF URL, Google Drive Share Link, or Website URL
                                        </label>
                                        <Input
                                            type="url"
                                            required
                                            placeholder="https://drive.google.com/file/d/... or https://gr.maharashtra.gov.in/..."
                                            value={docUrl}
                                            onChange={(e) => setDocUrl(e.target.value)}
                                            className="bg-slate-50 border-slate-200 text-xs sm:text-sm h-11 rounded-xl"
                                        />
                                        <p className="text-[11px] text-slate-500">
                                            Google Drive links must be set to &ldquo;Anyone with the link can view&rdquo;. Website links automatically extract linked PDFs or page rules.
                                        </p>
                                    </div>
                                )}

                                <Button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="w-full sm:w-auto h-10 px-6 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs sm:text-sm cursor-pointer flex items-center justify-center gap-2"
                                >
                                    {isSubmitting ? <Loader2 size={15} className="animate-spin" /> : <UploadCloud size={15} />}
                                    {isSubmitting ? "Indexing Document..." : "Index & Save to Knowledge Base"}
                                </Button>
                            </form>

                            {submitStatus && (
                                <div
                                    className={`text-xs sm:text-sm font-semibold px-4 py-3 rounded-xl border flex items-center justify-between gap-2 ${
                                        submitStatus.type === "success"
                                            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                                            : "bg-rose-50 border-rose-200 text-rose-800"
                                    }`}
                                >
                                    <span>{submitStatus.message}</span>
                                    {submitStatus.type === "success" && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() => setActiveSection("search")}
                                            className="h-7 px-3 text-xs font-bold border-emerald-300 bg-white text-emerald-800 rounded-lg cursor-pointer shrink-0"
                                        >
                                            Ask Question →
                                        </Button>
                                    )}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}

                {/* TAB 3: INDEXED LIBRARY */}
                {activeSection === "library" && (
                    <Card className="border-slate-200 shadow-sm rounded-2xl bg-white">
                        <CardContent className="p-4 sm:p-6 space-y-4">
                            <div className="flex items-center justify-between gap-2">
                                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                                    <FileText size={17} className="text-indigo-600" />
                                    Indexed GRs, Rulebooks &amp; Websites ({documents.length})
                                </h2>
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => setActiveSection("upload")}
                                    className="h-8 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
                                >
                                    + Add New
                                </Button>
                            </div>

                            {documents.length === 0 ? (
                                <div className="text-center py-8 text-xs sm:text-sm text-slate-500">
                                    No documents indexed yet. Click <strong>+ Add New</strong> to upload a PDF, Google Drive link, or website.
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {documents.map((doc) => (
                                        <div
                                            key={doc.id}
                                            className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/90 flex items-center justify-between gap-3"
                                        >
                                            <div className="min-w-0 space-y-1">
                                                <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">{doc.title}</div>
                                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                                                    <span>{doc.page_count} {doc.page_count === 1 ? "page" : "pages"}</span>
                                                    <span>•</span>
                                                    <span>{doc.department}</span>
                                                    <span
                                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                                            doc.is_verified
                                                                ? "bg-emerald-100 text-emerald-800"
                                                                : "bg-blue-100 text-blue-800"
                                                        }`}
                                                    >
                                                        {doc.is_verified ? "Official" : "Community"}
                                                    </span>
                                                </div>
                                            </div>
                                            {doc.source_url && (
                                                <a
                                                    href={doc.source_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 bg-white hover:bg-indigo-50 border border-indigo-200 px-2.5 py-1.5 rounded-lg shrink-0"
                                                >
                                                    Open
                                                    <ExternalLink size={12} />
                                                </a>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}
