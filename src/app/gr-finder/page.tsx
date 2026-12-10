"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useDebounce } from "use-debounce";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
    BookOpenCheck,
    Search,
    FileUp,
    ExternalLink,
    AlertCircle,
    Loader2,
    CheckCircle2,
    Download,
    FileText,
    Trash2,
    Copy,
    Check,
    HardDrive,
    Globe,
    Scissors,
    RefreshCw,
    X,
} from "lucide-react";
import {
    extractPdfPages,
    extractPdfTextByPage,
    formatFileSize,
    hasSelectableText,
    MAX_PDF_SIZE_BYTES,
    searchPdfPages,
    type PageSearchMatch,
    type PdfPageText,
} from "@/lib/pdf-tools";
import {
    deleteDevicePdf,
    getDevicePdfBlob,
    listDevicePdfs,
    saveDevicePdf,
    type DevicePdfSummary,
} from "@/lib/device-pdf-db";

interface OfficialRuleDoc {
    id: string;
    title: string;
    category: string;
    grNumber?: string | null;
    documentDate?: string | null;
    fileName: string;
    fileSize: number;
    pageCount: number;
    publicUrl: string;
    pages: PdfPageText[];
    createdAt: string;
}

type UnifiedDoc =
    | {
          source: "official";
          id: string;
          title: string;
          category: string;
          grNumber?: string | null;
          documentDate?: string | null;
          fileName: string;
          fileSize: number;
          pageCount: number;
          pages: PdfPageText[];
          publicUrl: string;
          createdAt: string;
      }
    | {
          source: "device";
          id: string;
          title: string;
          category: string;
          fileName: string;
          fileSize: number;
          pageCount: number;
          pages: PdfPageText[];
          createdAt: string;
      };

function HighlightedSnippet({ text, query }: { text: string; query: string }) {
    const terms = query
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    if (terms.length === 0) return <>{text}</>;
    const regex = new RegExp(`(${terms.join("|")})`, "gi");
    const parts = text.split(regex);
    return (
        <>
            {parts.map((part, idx) =>
                idx % 2 === 1 ? (
                    <mark key={idx} className="bg-yellow-200 text-slate-900 rounded px-0.5 font-semibold">
                        {part}
                    </mark>
                ) : (
                    <React.Fragment key={idx}>{part}</React.Fragment>
                )
            )}
        </>
    );
}

export default function RuleAndDocumentFinderPage() {
    const [officialDocs, setOfficialDocs] = useState<OfficialRuleDoc[]>([]);
    const [officialConfigured, setOfficialConfigured] = useState(true);
    const [deviceDocs, setDeviceDocs] = useState<DevicePdfSummary[]>([]);
    const [loading, setLoading] = useState(true);

    const [activeTab, setActiveTab] = useState<"all" | "official" | "device">("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedQuery] = useDebounce(searchQuery, 180);
    const [selectedCategory, setSelectedCategory] = useState("All");

    // Device PDF Upload state
    const [uploadingDevice, setUploadingDevice] = useState(false);
    const [uploadProgress, setUploadProgress] = useState("");
    const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Inspector / Extractor Modal state
    const [inspectDoc, setInspectDoc] = useState<UnifiedDoc | null>(null);
    const [inspectPage, setInspectPage] = useState(1);
    const [extractFrom, setExtractFrom] = useState(1);
    const [extractTo, setExtractTo] = useState(1);
    const [extractingPdf, setExtractingPdf] = useState(false);
    const [copiedPage, setCopiedPage] = useState(false);

    const loadAllDocuments = async () => {
        setLoading(true);
        try {
            const [localList, officialRes] = await Promise.all([
                listDevicePdfs().catch(() => [] as DevicePdfSummary[]),
                fetch("/api/rules", { cache: "no-store" })
                    .then((r) => r.json())
                    .catch(() => ({ configured: false, documents: [] })),
            ]);
            setDeviceDocs(localList);
            setOfficialConfigured(Boolean(officialRes.configured));
            if (Array.isArray(officialRes.documents)) {
                setOfficialDocs(officialRes.documents);
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAllDocuments();
    }, []);

    const unifiedDocs: UnifiedDoc[] = useMemo(() => {
        const official: UnifiedDoc[] = officialDocs.map((d) => ({
            source: "official",
            id: d.id,
            title: d.title,
            category: d.category,
            grNumber: d.grNumber,
            documentDate: d.documentDate,
            fileName: d.fileName,
            fileSize: d.fileSize,
            pageCount: d.pageCount,
            pages: d.pages || [],
            publicUrl: d.publicUrl,
            createdAt: d.createdAt,
        }));
        const device: UnifiedDoc[] = deviceDocs.map((d) => ({
            source: "device",
            id: d.id,
            title: d.title,
            category: d.category,
            fileName: d.fileName,
            fileSize: d.fileSize,
            pageCount: d.pageCount,
            pages: d.pages || [],
            createdAt: d.createdAt,
        }));
        return [...device, ...official].sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    }, [officialDocs, deviceDocs]);

    const categories = useMemo(() => {
        const set = new Set<string>(["All"]);
        for (const d of unifiedDocs) {
            if (d.category) set.add(d.category);
        }
        return Array.from(set);
    }, [unifiedDocs]);

    const totalDeviceBytes = useMemo(
        () => deviceDocs.reduce((sum, d) => sum + (d.fileSize || 0), 0),
        [deviceDocs]
    );

    const filteredResults = useMemo(() => {
        const q = debouncedQuery.trim().toLowerCase();
        return unifiedDocs
            .filter((doc) => {
                if (activeTab !== "all" && doc.source !== activeTab) return false;
                if (selectedCategory !== "All" && doc.category !== selectedCategory) return false;
                return true;
            })
            .map((doc) => {
                const matches: PageSearchMatch[] = q ? searchPdfPages(doc.pages, q) : [];
                const metaMatch =
                    !q ||
                    doc.title.toLowerCase().includes(q) ||
                    doc.category.toLowerCase().includes(q) ||
                    doc.fileName.toLowerCase().includes(q) ||
                    (doc.source === "official" && doc.grNumber?.toLowerCase().includes(q));

                return { doc, matches, metaMatch };
            })
            .filter((item) => !q || item.metaMatch || item.matches.length > 0);
    }, [unifiedDocs, activeTab, selectedCategory, debouncedQuery]);

    const handleDeviceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setNotice(null);

        if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
            setNotice({ type: "error", text: "Please select a valid PDF file." });
            e.target.value = "";
            return;
        }
        if (file.size > MAX_PDF_SIZE_BYTES) {
            setNotice({
                type: "error",
                text: `File size (${formatFileSize(file.size)}) exceeds the 50 MB limit.`,
            });
            e.target.value = "";
            return;
        }

        setUploadingDevice(true);
        setUploadProgress("Reading PDF on your device...");
        try {
            let pageCount = 1;
            let pages: PdfPageText[] = [];
            let textSkipped = false;
            try {
                const buffer = await file.arrayBuffer();
                const extracted = await extractPdfTextByPage(buffer, (cur, total) => {
                    setUploadProgress(`Indexing text: page ${cur} of ${total}...`);
                });
                pageCount = extracted.pageCount;
                pages = extracted.pages;
            } catch {
                textSkipped = true;
            }

            const id =
                typeof crypto !== "undefined" && crypto.randomUUID
                    ? crypto.randomUUID()
                    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

            const title = file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ");
            await saveDevicePdf({
                id,
                title,
                category: "My Personal PDF",
                fileName: file.name,
                fileSize: file.size,
                pageCount,
                pages,
                pdfBlob: file,
                createdAt: new Date().toISOString(),
            });

            setNotice({
                type: "success",
                text: textSkipped
                    ? `"${title}" saved on your device (text indexing skipped for this PDF; you can still open & download it).`
                    : `"${title}" (${pageCount} pages) saved privately on your device!`,
            });
            const updated = await listDevicePdfs();
            setDeviceDocs(updated);
            setActiveTab("device");
        } catch (err) {
            setNotice({
                type: "error",
                text: err instanceof Error ? err.message : "Failed to process PDF on device.",
            });
        } finally {
            setUploadingDevice(false);
            setUploadProgress("");
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    const handleDeleteDeviceDoc = async (id: string, title: string) => {
        if (!confirm(`Remove "${title}" from this device?`)) return;
        await deleteDevicePdf(id);
        setDeviceDocs((prev) => prev.filter((d) => d.id !== id));
        if (inspectDoc?.id === id) setInspectDoc(null);
    };

    const handleOpenPdf = async (doc: UnifiedDoc) => {
        if (doc.source === "official") {
            window.open(doc.publicUrl, "_blank", "noopener,noreferrer");
            return;
        }
        const blob = await getDevicePdfBlob(doc.id);
        if (!blob) {
            setNotice({ type: "error", text: "PDF file not found in device storage." });
            return;
        }
        const url = URL.createObjectURL(blob);
        window.open(url, "_blank", "noopener,noreferrer");
        setTimeout(() => URL.revokeObjectURL(url), 60000);
    };

    const handleDownloadFullPdf = async (doc: UnifiedDoc) => {
        try {
            let blob: Blob;
            if (doc.source === "official") {
                const res = await fetch(doc.publicUrl);
                if (!res.ok) throw new Error("Could not download PDF file.");
                blob = await res.blob();
            } else {
                const localBlob = await getDevicePdfBlob(doc.id);
                if (!localBlob) throw new Error("PDF file not found in device storage.");
                blob = localBlob;
            }
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = doc.fileName || `${doc.title.replace(/[^a-zA-Z0-9_-]+/g, "_")}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 10000);
        } catch (err) {
            setNotice({
                type: "error",
                text: err instanceof Error ? err.message : "Failed to download PDF.",
            });
        }
    };

    const handleDownloadSinglePage = async (doc: UnifiedDoc, pageNumber: number) => {
        try {
            let sourceBuffer: ArrayBuffer;
            if (doc.source === "device") {
                const blob = await getDevicePdfBlob(doc.id);
                if (!blob) throw new Error("Local PDF not found.");
                sourceBuffer = await blob.arrayBuffer();
            } else {
                const res = await fetch(doc.publicUrl);
                if (!res.ok) throw new Error("Could not download PDF page.");
                sourceBuffer = await res.arrayBuffer();
            }
            const outBytes = await extractPdfPages(sourceBuffer, pageNumber, pageNumber);
            const blob = new Blob([new Uint8Array(outBytes)], { type: "application/pdf" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${doc.title.replace(/[^a-zA-Z0-9_-]+/g, "_")}_Page_${pageNumber}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 10000);
        } catch (err) {
            setNotice({
                type: "error",
                text: err instanceof Error ? err.message : "Failed to download page.",
            });
        }
    };

    const openInspector = (doc: UnifiedDoc, initialPage = 1) => {
        setInspectDoc(doc);
        setInspectPage(initialPage);
        setExtractFrom(initialPage);
        setExtractTo(Math.min(doc.pageCount, initialPage));
        setCopiedPage(false);
    };

    const handleCopyPageText = async () => {
        if (!inspectDoc) return;
        const pageObj = inspectDoc.pages.find((p) => p.pageNumber === inspectPage);
        const text = pageObj?.text || "";
        if (!text) return;
        await navigator.clipboard.writeText(text);
        setCopiedPage(true);
        setTimeout(() => setCopiedPage(false), 2000);
    };

    const handleExtractPagesDownload = async () => {
        if (!inspectDoc) return;
        setExtractingPdf(true);
        try {
            let sourceBuffer: ArrayBuffer;
            if (inspectDoc.source === "device") {
                const blob = await getDevicePdfBlob(inspectDoc.id);
                if (!blob) throw new Error("Local PDF not found.");
                sourceBuffer = await blob.arrayBuffer();
            } else {
                const res = await fetch(inspectDoc.publicUrl);
                if (!res.ok) throw new Error("Could not download PDF for extraction.");
                sourceBuffer = await res.arrayBuffer();
            }

            const outBytes = await extractPdfPages(sourceBuffer, extractFrom, extractTo);
            const blob = new Blob([new Uint8Array(outBytes)], { type: "application/pdf" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${inspectDoc.title.replace(/[^a-zA-Z0-9_-]+/g, "_")}_p${extractFrom}-${extractTo}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 10000);
        } catch (err) {
            setNotice({
                type: "error",
                text: err instanceof Error ? err.message : "Failed to extract pages.",
            });
        } finally {
            setExtractingPdf(false);
        }
    };

    const currentInspectText =
        inspectDoc?.pages.find((p) => p.pageNumber === inspectPage)?.text ||
        "No selectable text found on this page (it may be a scanned image PDF).";

    return (
        <div className="min-h-screen bg-slate-50 py-6 px-4">
            <div className="max-w-5xl mx-auto space-y-5">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
                            <BookOpenCheck className="w-6 h-6" />
                        </div>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                                नियमकोश (NiyamKosh)
                            </h1>
                            <p className="text-xs sm:text-sm text-slate-500">
                                सर्व शासन निर्णय (GR) शोधा व तुमचे खाजगी PDF सुरक्षित ठेवा (Max 50 MB)
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="application/pdf,.pdf"
                            onChange={handleDeviceUpload}
                            className="hidden"
                        />
                        <Button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploadingDevice}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                            size="sm"
                        >
                            {uploadingDevice ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <FileUp className="w-4 h-4" />
                            )}
                            Add PDF to My Device
                        </Button>
                    </div>
                </div>

                {/* Upload Progress / Notices */}
                {uploadProgress && (
                    <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded-lg p-3 text-xs flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>{uploadProgress}</span>
                    </div>
                )}

                {notice && (
                    <div
                        className={`rounded-lg p-3 text-xs flex items-center justify-between gap-2 border ${
                            notice.type === "success"
                                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                                : "bg-red-50 border-red-200 text-red-700"
                        }`}
                    >
                        <div className="flex items-center gap-2">
                            {notice.type === "success" ? (
                                <CheckCircle2 className="w-4 h-4 shrink-0" />
                            ) : (
                                <AlertCircle className="w-4 h-4 shrink-0" />
                            )}
                            <span>{notice.text}</span>
                        </div>
                        <button onClick={() => setNotice(null)} className="p-0.5 hover:opacity-70">
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </div>
                )}

                {/* Search & Filters */}
                <Card className="shadow-sm">
                    <CardContent className="p-4 space-y-3">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                (document.activeElement as HTMLElement | null)?.blur();
                            }}
                            className="flex gap-2"
                        >
                            <div className="relative flex-1">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <Input
                                    type="text"
                                    inputMode="text"
                                    autoComplete="on"
                                    autoCorrect="on"
                                    spellCheck={true}
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search keywords inside PDFs, GR number, or title..."
                                    className="pl-9 pr-9 h-10"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery("")}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                            <Button
                                type="submit"
                                className="bg-blue-600 hover:bg-blue-700 text-white h-10 px-4 gap-1.5 shrink-0 font-semibold"
                            >
                                <Search className="w-4 h-4" />
                                Search
                            </Button>
                        </form>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-1.5">
                                <Button
                                    variant={activeTab === "all" ? "default" : "outline"}
                                    size="sm"
                                    onClick={() => setActiveTab("all")}
                                >
                                    All ({unifiedDocs.length})
                                </Button>
                                <Button
                                    variant={activeTab === "official" ? "default" : "outline"}
                                    size="sm"
                                    onClick={() => setActiveTab("official")}
                                    className="gap-1.5"
                                >
                                    <Globe className="w-3.5 h-3.5" />
                                    Official Rules ({officialDocs.length})
                                </Button>
                                <Button
                                    variant={activeTab === "device" ? "default" : "outline"}
                                    size="sm"
                                    onClick={() => setActiveTab("device")}
                                    className="gap-1.5"
                                >
                                    <HardDrive className="w-3.5 h-3.5" />
                                    My Device PDFs ({deviceDocs.length})
                                </Button>
                            </div>

                            <div className="flex items-center gap-2">
                                <select
                                    value={selectedCategory}
                                    onChange={(e) => setSelectedCategory(e.target.value)}
                                    className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                                >
                                    {categories.map((cat) => (
                                        <option key={cat} value={cat}>
                                            Category: {cat}
                                        </option>
                                    ))}
                                </select>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={loadAllDocuments}
                                    disabled={loading}
                                    className="h-8 px-2.5 text-xs gap-1"
                                    title="Refresh documents"
                                >
                                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                                    Refresh
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Privacy & Info Banner */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-emerald-900 flex items-start gap-2.5">
                        <HardDrive className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                        <div>
                            <span className="font-semibold">My Device PDFs (100% Private):</span> PDFs you add are
                            saved only inside this device&apos;s browser storage (IndexedDB). They are never sent to our
                            server.
                            {deviceDocs.length > 0 && (
                                <span className="block mt-1 font-medium text-emerald-800">
                                    Stored on device: {deviceDocs.length} file{deviceDocs.length > 1 ? "s" : ""} ({formatFileSize(totalDeviceBytes)})
                                </span>
                            )}
                        </div>
                    </div>
                    <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3 text-indigo-900 flex items-start gap-2.5">
                        <Globe className="w-4 h-4 text-indigo-700 shrink-0 mt-0.5" />
                        <div>
                            <span className="font-semibold">Official Rules (Admin Library):</span>{" "}
                            {officialConfigured
                                ? "Shared government rules & GRs published by Admin for all users."
                                : "Official cloud library is awaiting Supabase setup by Admin."}
                        </div>
                    </div>
                </div>

                {/* Results List */}
                {loading ? (
                    <Card>
                        <CardContent className="p-10 flex items-center justify-center gap-2 text-slate-500 text-sm">
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Loading documents...
                        </CardContent>
                    </Card>
                ) : filteredResults.length === 0 ? (
                    <Card>
                        <CardContent className="p-10 text-center space-y-2">
                            <FileText className="w-8 h-8 text-slate-300 mx-auto" />
                            <p className="text-sm font-medium text-slate-700">
                                {searchQuery ? "No matching documents or pages found." : "No PDFs added yet."}
                            </p>
                            <p className="text-xs text-slate-500">
                                Click &quot;Add PDF to My Device&quot; above to upload your personal PDFs (up to 50 MB),
                                or ask Admin to publish official GRs.
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="space-y-3">
                        {filteredResults.map(({ doc, matches }) => (
                            <Card key={`${doc.source}-${doc.id}`} className="shadow-sm hover:border-blue-200 transition-colors">
                                <CardContent className="p-4 space-y-3">
                                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span
                                                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                                                        doc.source === "device"
                                                            ? "bg-emerald-100 text-emerald-800"
                                                            : "bg-indigo-100 text-indigo-800"
                                                    }`}
                                                >
                                                    {doc.source === "device" ? "My Device (Private)" : "Official (Admin)"}
                                                </span>
                                                <span className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                                                    {doc.category}
                                                </span>
                                                {doc.source === "official" && doc.grNumber && (
                                                    <span className="text-[11px] text-slate-600 font-medium">
                                                        GR: {doc.grNumber}
                                                    </span>
                                                )}
                                                {!hasSelectableText(doc.pages) && (
                                                    <span className="text-[11px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-medium">
                                                        Scanned PDF (Title/GR search)
                                                    </span>
                                                )}
                                            </div>
                                            <h2 className="text-base font-bold text-slate-900">{doc.title}</h2>
                                            <p className="text-xs text-slate-500">
                                                {doc.fileName} • {doc.pageCount} pages • {formatFileSize(doc.fileSize)}
                                            </p>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => openInspector(doc, matches[0]?.pageNumber || 1)}
                                                className="gap-1.5"
                                            >
                                                <Scissors className="w-3.5 h-3.5" />
                                                Extract / Text
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleDownloadFullPdf(doc)}
                                                className="gap-1.5 text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                                            >
                                                <Download className="w-3.5 h-3.5" />
                                                Download
                                            </Button>
                                            <Button
                                                variant="default"
                                                size="sm"
                                                onClick={() => handleOpenPdf(doc)}
                                                className="gap-1.5"
                                            >
                                                <ExternalLink className="w-3.5 h-3.5" />
                                                Open PDF
                                            </Button>
                                            {doc.source === "device" && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => handleDeleteDeviceDoc(doc.id, doc.title)}
                                                    className="text-red-600 hover:text-red-700 hover:bg-red-50 px-2"
                                                    title="Delete from device"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            )}
                                        </div>
                                    </div>

                                    {matches.length > 0 && (
                                        <div className="bg-amber-50/70 border border-amber-200/80 rounded-lg p-3 space-y-2.5">
                                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                                <div className="font-semibold text-amber-900">
                                                    Matched on {matches.length} page{matches.length > 1 ? "s" : ""} (Page No:{" "}
                                                    {matches
                                                        .slice(0, 6)
                                                        .map((m) => m.pageNumber)
                                                        .join(", ")}
                                                    {matches.length > 6 ? "..." : ""})
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDownloadFullPdf(doc)}
                                                    className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-800 underline font-semibold"
                                                >
                                                    <Download className="w-3.5 h-3.5" />
                                                    Download File ({doc.fileName})
                                                </button>
                                            </div>
                                            <div className="space-y-1.5">
                                                {matches.slice(0, 3).map((m) => (
                                                    <div
                                                        key={m.pageNumber}
                                                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white border border-amber-100 rounded p-2"
                                                    >
                                                        <button
                                                            type="button"
                                                            onClick={() => openInspector(doc, m.pageNumber)}
                                                            className="flex-1 text-left text-xs hover:text-blue-900 transition-colors"
                                                        >
                                                            <span className="inline-block font-bold bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded mr-2">
                                                                Page {m.pageNumber}
                                                            </span>
                                                            <span className="text-slate-700">
                                                                <HighlightedSnippet text={m.snippet} query={debouncedQuery} />
                                                            </span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDownloadSinglePage(doc, m.pageNumber)}
                                                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded px-2 py-1 shrink-0"
                                                        >
                                                            <Download className="w-3 h-3" />
                                                            Download Page {m.pageNumber}
                                                        </button>
                                                    </div>
                                                ))}
                                                {matches.length > 3 && (
                                                    <p className="text-[11px] text-amber-800">
                                                        + {matches.length - 3} more matching pages (click Extract / Text to browse all)
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}

                {/* Page Text & PDF Page Extractor Modal */}
                {inspectDoc && (
                    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-xl overflow-hidden">
                            <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <h3 className="font-bold text-slate-900 truncate">{inspectDoc.title}</h3>
                                    <p className="text-xs text-slate-500">
                                        {inspectDoc.pageCount} total pages • Copy text or extract specific pages
                                    </p>
                                </div>
                                <button
                                    onClick={() => setInspectDoc(null)}
                                    className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="p-4 space-y-4 overflow-y-auto flex-1">
                                {/* Extract Pages Bar */}
                                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-wrap items-end gap-3">
                                    <div>
                                        <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                                            From Page
                                        </label>
                                        <Input
                                            type="number"
                                            min={1}
                                            max={inspectDoc.pageCount}
                                            value={extractFrom}
                                            onChange={(e) => setExtractFrom(Math.max(1, Number(e.target.value) || 1))}
                                            className="w-24 h-8 text-xs"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                                            To Page
                                        </label>
                                        <Input
                                            type="number"
                                            min={1}
                                            max={inspectDoc.pageCount}
                                            value={extractTo}
                                            onChange={(e) =>
                                                setExtractTo(
                                                    Math.min(inspectDoc.pageCount, Math.max(1, Number(e.target.value) || 1))
                                                )
                                            }
                                            className="w-24 h-8 text-xs"
                                        />
                                    </div>
                                    <Button
                                        size="sm"
                                        onClick={handleExtractPagesDownload}
                                        disabled={extractingPdf}
                                        className="gap-1.5"
                                    >
                                        {extractingPdf ? (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : (
                                            <Download className="w-3.5 h-3.5" />
                                        )}
                                        Download Extracted Pages PDF
                                    </Button>
                                </div>

                                {/* Page Text Viewer */}
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                disabled={inspectPage <= 1}
                                                onClick={() => setInspectPage((p) => Math.max(1, p - 1))}
                                            >
                                                Prev
                                            </Button>
                                            <span className="text-xs font-semibold text-slate-700">
                                                Page {inspectPage} of {inspectDoc.pageCount}
                                            </span>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                disabled={inspectPage >= inspectDoc.pageCount}
                                                onClick={() =>
                                                    setInspectPage((p) => Math.min(inspectDoc.pageCount, p + 1))
                                                }
                                            >
                                                Next
                                            </Button>
                                        </div>

                                        <Button variant="outline" size="sm" onClick={handleCopyPageText} className="gap-1.5">
                                            {copiedPage ? (
                                                <>
                                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                                    Copied
                                                </>
                                            ) : (
                                                <>
                                                    <Copy className="w-3.5 h-3.5" />
                                                    Copy Page Text
                                                </>
                                            )}
                                        </Button>
                                    </div>

                                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed min-h-[180px] max-h-[320px] overflow-y-auto">
                                        <HighlightedSnippet text={currentInspectText} query={debouncedQuery} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
