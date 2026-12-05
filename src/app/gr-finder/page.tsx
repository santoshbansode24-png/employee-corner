"use client";

import React, { useState, useRef, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
    BookOpenCheck,
    Search,
    Plus,
    FileUp,
    Link2,
    ExternalLink,
    AlertCircle,
    Loader2,
    X,
    CheckCircle2,
    Download,
    FileText,
    FolderLock,
} from "lucide-react";

interface Citation {
    document_title: string;
    page_number: number;
    source_url: string;
    download_url?: string;
}

interface VaultDocument {
    id: string;
    title: string;
    source_url: string | null;
    download_url?: string;
    department: string;
    page_count: number;
    upload_date: string;
}

interface GroupedCitation {
    document_title: string;
    pages: number[];
    primaryPage: number;
    source_url: string;
    download_url: string;
}

interface QueryResult {
    answer: string;
    citations: Citation[];
}

export default function GrRuleFinderPage() {
    const [showVault, setShowVault] = useState(false);
    const [vaultDocs, setVaultDocs] = useState<VaultDocument[]>([]);
    const [selectedDoc, setSelectedDoc] = useState<VaultDocument | null>(null);

    const [query, setQuery] = useState("");
    const [isSearching, setIsSearching] = useState(false);
    const [result, setResult] = useState<QueryResult | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // + Menu & Upload/Link state
    const [showPlusMenu, setShowPlusMenu] = useState(false);
    const [showLinkInput, setShowLinkInput] = useState(false);
    const [linkUrl, setLinkUrl] = useState("");
    const [isUploading, setIsUploading] = useState(false);
    const [uploadNotice, setUploadNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const fetchVaultDocs = async (signal?: AbortSignal) => {
        try {
            const res = await fetch("/api/gr-finder", { signal });
            const data = await res.json();
            if (Array.isArray(data.documents)) {
                setVaultDocs(data.documents);
            }
        } catch {
            // Keep UI responsive even if vault list fails or aborts
        }
    };

    useEffect(() => {
        const controller = new AbortController();
        fetchVaultDocs(controller.signal);
        return () => controller.abort();
    }, []);

    const handleSearch = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (isSearching) return;

        const text = query.trim();
        if (text.length < 3) {
            setErrorMsg("Please enter a question (at least 3 characters).");
            return;
        }

        setIsSearching(true);
        setErrorMsg(null);
        setResult(null);
        setShowPlusMenu(false);

        try {
            const res = await fetch("/api/gr-finder", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "query",
                    query: text,
                    document_id: selectedDoc?.id,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                setErrorMsg(data.detail || data.error || "Search failed. Please try again.");
                return;
            }
            setResult(data);
        } catch {
            setErrorMsg("Network error while searching.");
        } finally {
            setIsSearching(false);
        }
    };

    const handlePdfSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        e.target.value = "";

        setShowPlusMenu(false);
        setIsUploading(true);
        setUploadNotice(null);

        try {
            const formData = new FormData();
            formData.append("file", file);
            formData.append("title", file.name.replace(/\.pdf$/i, ""));

            const res = await fetch("/api/gr-finder", {
                method: "POST",
                body: formData,
            });
            const data = await res.json();
            if (!res.ok) {
                setUploadNotice({ type: "error", text: data.detail || data.error || "PDF upload failed." });
                return;
            }
            setUploadNotice({ type: "success", text: `Added "${file.name}" to GR Pocket Vault — ready to search.` });
            fetchVaultDocs();
        } catch {
            setUploadNotice({ type: "error", text: "Network error while uploading PDF." });
        } finally {
            setIsUploading(false);
        }
    };

    const handleAddLink = async (e: React.FormEvent) => {
        e.preventDefault();
        const url = linkUrl.trim();
        if (!url) return;

        setIsUploading(true);
        setUploadNotice(null);

        try {
            const res = await fetch("/api/gr-finder", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "submit-url", url }),
            });
            const data = await res.json();
            if (!res.ok) {
                setUploadNotice({ type: "error", text: data.detail || data.error || "Could not add link." });
                return;
            }
            setUploadNotice({ type: "success", text: data.message || "Added to GR Pocket Vault — ready to search." });
            setLinkUrl("");
            setShowLinkInput(false);
            fetchVaultDocs();
        } catch {
            setUploadNotice({ type: "error", text: "Network error while adding link." });
        } finally {
            setIsUploading(false);
        }
    };

    const buildCitationUrl = (url: string, pageNumber: number) => {
        if (!url) return "";
        if (url.toLowerCase().includes(".pdf") && !url.includes("#")) {
            return `${url}#page=${pageNumber}`;
        }
        return url;
    };

    const groupedCitations: GroupedCitation[] = React.useMemo(() => {
        if (!result?.citations?.length) return [];
        const map = new Map<string, GroupedCitation>();
        for (const cit of result.citations) {
            const existing = map.get(cit.document_title);
            if (existing) {
                if (!existing.pages.includes(cit.page_number)) {
                    existing.pages.push(cit.page_number);
                }
                if (!existing.source_url && cit.source_url) existing.source_url = cit.source_url;
                if (!existing.download_url && (cit.download_url || cit.source_url)) {
                    existing.download_url = cit.download_url || cit.source_url;
                }
            } else {
                map.set(cit.document_title, {
                    document_title: cit.document_title,
                    pages: [cit.page_number],
                    primaryPage: cit.page_number,
                    source_url: cit.source_url || "",
                    download_url: cit.download_url || cit.source_url || "",
                });
            }
        }
        return Array.from(map.values());
    }, [result]);

    const downloadableDocs = groupedCitations.filter((c) => Boolean(c.download_url));

    const handleDownloadAll = () => {
        downloadableDocs.forEach((doc, idx) => {
            setTimeout(() => {
                window.open(doc.download_url, "_blank", "noopener,noreferrer");
            }, idx * 250);
        });
    };

    return (
        <div className="min-h-screen bg-slate-50/60 py-5 px-3 sm:px-6 font-sans">
            <div className="max-w-3xl mx-auto space-y-4">

                {/* Header with Separate GR Pocket Vault Button */}
                <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
                            <BookOpenCheck size={19} />
                        </div>
                        <div>
                            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">
                                GR &amp; Rule Finder
                            </h1>
                            <p className="text-xs text-slate-500">
                                Ask any question or tap <strong>+</strong> to add a PDF, website link, or Drive link
                            </p>
                        </div>
                    </div>

                    <Button
                        type="button"
                        onClick={() => setShowVault((prev) => !prev)}
                        className={`h-9 px-3.5 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-sm ${
                            showVault
                                ? "bg-slate-900 hover:bg-slate-800 text-white"
                                : "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white"
                        }`}
                    >
                        <FolderLock size={14} />
                        <span>{showVault ? "Back to Search" : `GR Pocket Vault (${vaultDocs.length})`}</span>
                    </Button>
                </div>

                {/* Hidden PDF File Input */}
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf"
                    onChange={handlePdfSelected}
                    className="hidden"
                />

                {/* Separate GR Pocket Vault View */}
                {showVault ? (
                    <Card className="border-emerald-200/80 shadow-sm rounded-2xl bg-white">
                        <CardContent className="p-4 sm:p-5 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                                <div>
                                    <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                                        GR Pocket Vault (GR पॉकेट संग्रह)
                                    </h2>
                                    <p className="text-[11px] text-slate-500">
                                        Public Vault: Uploaded GRs are shared with all employees (do not upload personal files).
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button
                                        type="button"
                                        size="sm"
                                        disabled={isUploading}
                                        onClick={() => fileInputRef.current?.click()}
                                        className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer flex items-center gap-1"
                                    >
                                        <FileUp size={13} />
                                        + Upload PDF
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                            setShowVault(false);
                                            setShowLinkInput(true);
                                        }}
                                        className="h-8 px-3 rounded-lg border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-bold text-xs cursor-pointer flex items-center gap-1"
                                    >
                                        <Link2 size={13} />
                                        + Add Link
                                    </Button>
                                </div>
                            </div>

                            {vaultDocs.length === 0 ? (
                                <div className="text-center py-8 text-xs sm:text-sm text-slate-500">
                                    No documents in GR Pocket Vault yet. Upload a PDF or add a link!
                                </div>
                            ) : (
                                <div className="space-y-2.5">
                                    {vaultDocs.map((doc) => {
                                        const dlUrl = doc.download_url || doc.source_url || "";
                                        return (
                                            <div
                                                key={doc.id}
                                                className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                            >
                                                <div className="min-w-0 space-y-0.5">
                                                    <div className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5 truncate">
                                                        <FileText size={14} className="text-indigo-600 shrink-0" />
                                                        <span className="truncate">{doc.title}</span>
                                                    </div>
                                                    <div className="text-[11px] text-slate-500 font-medium">
                                                        {doc.page_count} {doc.page_count === 1 ? "page" : "pages"} • Added {doc.upload_date}
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2 shrink-0">
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        onClick={() => {
                                                            setSelectedDoc(doc);
                                                            setShowVault(false);
                                                            setResult(null);
                                                        }}
                                                        className="h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer"
                                                    >
                                                        Ask This Doc
                                                    </Button>
                                                    {dlUrl && (
                                                        <a
                                                            href={dlUrl}
                                                            download
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-xs"
                                                        >
                                                            <Download size={13} />
                                                            Download
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ) : (
                <>
                {/* Selected Single-Document Filter Pill */}
                {selectedDoc && (
                    <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 text-emerald-900 px-3.5 py-2 rounded-xl text-xs font-bold">
                        <span className="truncate">
                            Searching strictly inside: <span className="font-extrabold">{selectedDoc.title}</span>
                        </span>
                        <button
                            type="button"
                            onClick={() => setSelectedDoc(null)}
                            className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-950 cursor-pointer shrink-0"
                        >
                            <X size={14} />
                            All Docs
                        </button>
                    </div>
                )}

                {/* Simple Search Bar with + Button & Search Button */}
                <Card className="border-slate-200 shadow-sm rounded-2xl bg-white overflow-visible">
                    <CardContent className="p-3 sm:p-4 space-y-3">
                        <form onSubmit={handleSearch} className="flex items-center gap-2 relative">
                            {/* + Button */}
                            <div className="relative shrink-0">
                                <button
                                    type="button"
                                    disabled={isUploading}
                                    onClick={() => {
                                        setShowPlusMenu((prev) => !prev);
                                        setShowLinkInput(false);
                                    }}
                                    aria-label="Add PDF, website link, or Drive link"
                                    className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 flex items-center justify-center cursor-pointer transition-colors"
                                >
                                    {isUploading ? <Loader2 size={18} className="animate-spin text-indigo-600" /> : <Plus size={20} />}
                                </button>

                                {/* + Menu Popover */}
                                {showPlusMenu && (
                                    <div className="absolute left-0 top-12 z-30 w-56 bg-white border border-slate-200 rounded-xl shadow-lg p-1.5 space-y-1">
                                        <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-bold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer text-left"
                                        >
                                            <FileUp size={15} className="text-emerald-600 shrink-0" />
                                            Upload PDF File
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setShowPlusMenu(false);
                                                setShowLinkInput(true);
                                            }}
                                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-bold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer text-left"
                                        >
                                            <Link2 size={15} className="text-indigo-600 shrink-0" />
                                            Add Website / Drive Link
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Query Input */}
                            <div className="relative flex-1">
                                <Input
                                    type="text"
                                    placeholder="Ask in Marathi or English..."
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    className="pr-8 bg-slate-50 border-slate-200 focus-visible:ring-indigo-500 text-sm h-10 rounded-xl"
                                />
                                {query && (
                                    <button
                                        type="button"
                                        onClick={() => setQuery("")}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                                        aria-label="Clear query"
                                    >
                                        <X size={15} />
                                    </button>
                                )}
                            </div>

                            {/* Search Button */}
                            <Button
                                type="submit"
                                disabled={isSearching}
                                className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm cursor-pointer flex items-center gap-1.5 shrink-0"
                            >
                                {isSearching ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
                                <span>Search</span>
                            </Button>
                        </form>

                        {/* Inline Website / Drive URL Input (shown when user picks Link from +) */}
                        {showLinkInput && (
                            <form onSubmit={handleAddLink} className="flex items-center gap-2 pt-2 border-t border-slate-100">
                                <Input
                                    type="url"
                                    required
                                    placeholder="Paste PDF URL, Website URL, or Google Drive link..."
                                    value={linkUrl}
                                    onChange={(e) => setLinkUrl(e.target.value)}
                                    className="flex-1 bg-slate-50 border-slate-200 text-xs sm:text-sm h-9 rounded-xl"
                                />
                                <Button
                                    type="submit"
                                    disabled={isUploading}
                                    className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer shrink-0"
                                >
                                    {isUploading ? "Adding..." : "Add"}
                                </Button>
                                <button
                                    type="button"
                                    onClick={() => setShowLinkInput(false)}
                                    className="p-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                                    aria-label="Close link input"
                                >
                                    <X size={16} />
                                </button>
                            </form>
                        )}

                        {/* Upload / Link Status */}
                        {uploadNotice && (
                            <div
                                className={`text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-2 ${
                                    uploadNotice.type === "success"
                                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                        : "bg-rose-50 text-rose-800 border border-rose-200"
                                }`}
                            >
                                {uploadNotice.type === "success" ? (
                                    <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                                ) : (
                                    <AlertCircle size={15} className="text-rose-600 shrink-0" />
                                )}
                                <span>{uploadNotice.text}</span>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Error */}
                {errorMsg && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-xs sm:text-sm font-semibold flex items-center gap-2">
                        <AlertCircle size={16} className="text-rose-600 shrink-0" />
                        <span>{errorMsg}</span>
                    </div>
                )}

                {/* Answer + Sources Below */}
                {result && (
                    <Card className="border-slate-200 shadow-sm rounded-2xl bg-white">
                        <CardContent className="p-4 sm:p-5 space-y-4">
                            <div className="text-sm text-slate-800 whitespace-pre-line leading-relaxed font-medium">
                                {result.answer}
                            </div>

                            {groupedCitations.length > 0 && (
                                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                                            Sources &amp; Exact Answer Pages
                                        </div>
                                        {downloadableDocs.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={handleDownloadAll}
                                                className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 rounded-lg cursor-pointer shadow-2xs"
                                            >
                                                <Download size={13} />
                                                Download All GRs ({downloadableDocs.length})
                                            </button>
                                        )}
                                    </div>
                                    <div className="space-y-2">
                                        {groupedCitations.map((cit, idx) => {
                                            const openHref = buildCitationUrl(cit.source_url, cit.primaryPage);
                                            const downloadHref = cit.download_url || cit.source_url;
                                            const sortedPages = [...cit.pages].sort((a, b) => a - b);
                                            return (
                                                <div
                                                    key={`${cit.document_title}-${idx}`}
                                                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/90"
                                                >
                                                    <div className="min-w-0 space-y-1">
                                                        <div className="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-1.5 truncate">
                                                            <FileText size={14} className="text-indigo-600 shrink-0" />
                                                            <span className="truncate">{cit.document_title}</span>
                                                        </div>
                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            <span className="inline-flex items-center text-[11px] font-extrabold text-emerald-800 bg-emerald-100 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                                                                Answer on Page No. {cit.primaryPage}
                                                            </span>
                                                            {sortedPages.length > 1 && (
                                                                <span className="text-[11px] font-semibold text-indigo-700">
                                                                    (All matched pages: {sortedPages.join(", ")})
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-2 shrink-0">
                                                        {downloadHref ? (
                                                            <a
                                                                href={downloadHref}
                                                                download
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-lg shadow-2xs"
                                                            >
                                                                <Download size={13} />
                                                                Download GR
                                                            </a>
                                                        ) : (
                                                            <span className="text-[11px] font-semibold text-slate-500">
                                                                Uploaded PDF
                                                            </span>
                                                        )}
                                                        {openHref && openHref !== downloadHref && (
                                                            <a
                                                                href={openHref}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 bg-white hover:bg-indigo-50 border border-indigo-200 px-2.5 py-1.5 rounded-lg"
                                                            >
                                                                Open
                                                                <ExternalLink size={12} />
                                                            </a>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}
                </>
                )}
            </div>
        </div>
    );
}
