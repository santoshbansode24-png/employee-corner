"use client";

import { PDFDocument } from "pdf-lib";

export const MAX_PDF_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

export interface PdfPageText {
    pageNumber: number;
    text: string;
}

export interface PageSearchMatch {
    pageNumber: number;
    snippet: string;
}

/**
 * Extracts text from every page of a PDF ArrayBuffer on the client using PDF.js.
 */
export async function extractPdfTextByPage(
    arrayBuffer: ArrayBuffer,
    onProgress?: (currentPage: number, totalPages: number) => void
): Promise<{ pageCount: number; pages: PdfPageText[] }> {
    const pdfjsLib = await import("pdfjs-dist");
    pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

    // Pass a copy because PDF.js transfers/detaches the underlying buffer in its worker.
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer.slice(0)) });
    const pdf = await loadingTask.promise;
    const totalPages = pdf.numPages;
    const pages: PdfPageText[] = [];

    for (let i = 1; i <= totalPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const text = content.items
            .map((item) => ("str" in item ? item.str : ""))
            .join(" ")
            .replace(/\s+/g, " ")
            .trim();

        pages.push({ pageNumber: i, text });
        page.cleanup();
        if (onProgress) onProgress(i, totalPages);

        // Yield to UI thread every 8 pages so mobile WebView stays responsive on large 50MB PDFs
        if (i % 8 === 0) {
            await new Promise((resolve) => setTimeout(resolve, 0));
        }
    }

    await pdf.cleanup();
    await loadingTask.destroy();
    return { pageCount: totalPages, pages };
}

export function hasSelectableText(pages: PdfPageText[]): boolean {
    return pages.some((p) => p.text && p.text.trim().length > 0);
}

/**
 * Returns true if the PDF is either scanned (no text) or uses legacy non-Unicode
 * Marathi fonts (e.g. Shree-Lipi/KrutiDev) that need OCR for accurate search.
 */
export function needsOcr(pages: PdfPageText[]): boolean {
    if (!hasSelectableText(pages)) return true;
    const sample = pages
        .slice(0, 3)
        .map((p) => p.text || "")
        .join(" ");
    const devanagariCount = (sample.match(/[\u0900-\u097F]/g) || []).length;
    const legacySymbolCount = (sample.match(/[\u00A1-\u00FF]/g) || []).length;
    return devanagariCount < 10 && legacySymbolCount > 15;
}

/**
 * Runs client-side Marathi + English OCR on PDF pages using PDF.js + Tesseract.js.
 */
export async function ocrPdfPages(
    arrayBuffer: ArrayBuffer,
    onProgress?: (currentPage: number, totalPages: number) => void,
    maxPages = 15
): Promise<{ pages: PdfPageText[]; ocrCount: number }> {
    const pdfjsLib = await import("pdfjs-dist");
    pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

    const { createWorker } = await import("tesseract.js");
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer.slice(0)) });
    const pdf = await loadingTask.promise;
    const totalToScan = Math.min(pdf.numPages, maxPages);
    const pages: PdfPageText[] = [];

    const worker = await createWorker("mar+eng");
    try {
        for (let i = 1; i <= totalToScan; i++) {
            if (onProgress) onProgress(i, totalToScan);
            const page = await pdf.getPage(i);
            const viewport = page.getViewport({ scale: 2.0 });
            const canvas = document.createElement("canvas");
            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);
            const ctx = canvas.getContext("2d");
            if (ctx) {
                await page.render({ canvasContext: ctx, canvas, viewport }).promise;
                const { data } = await worker.recognize(canvas);
                const text = (data?.text || "").replace(/\s+/g, " ").trim();
                pages.push({ pageNumber: i, text });
            } else {
                pages.push({ pageNumber: i, text: "" });
            }
            canvas.width = 0;
            canvas.height = 0;
            page.cleanup();
        }
    } finally {
        await worker.terminate();
        await pdf.cleanup();
        await loadingTask.destroy();
    }

    return { pages, ocrCount: totalToScan };
}

/**
 * Extracts a contiguous range of 1-based pages from a PDF into a new PDF byte array.
 */
export async function extractPdfPages(
    sourceBytes: ArrayBuffer | Uint8Array,
    fromPage: number,
    toPage: number
): Promise<Uint8Array> {
    const srcDoc = await PDFDocument.load(sourceBytes);
    const total = srcDoc.getPageCount();
    const start = Math.max(1, Math.min(fromPage, total));
    const end = Math.max(start, Math.min(toPage, total));

    const outDoc = await PDFDocument.create();
    const indices: number[] = [];
    for (let p = start; p <= end; p++) {
        indices.push(p - 1);
    }

    const copiedPages = await outDoc.copyPages(srcDoc, indices);
    for (const page of copiedPages) {
        outDoc.addPage(page);
    }

    return outDoc.save();
}

const STOP_WORDS = new Set([
    "how", "much", "many", "what", "when", "where", "which", "who", "why",
    "is", "are", "was", "were", "the", "a", "an", "in", "on", "at", "for",
    "of", "to", "from", "by", "with", "and", "or", "can", "i", "me", "my",
    "tell", "show", "find", "give", "please", "rule", "rules",
    // Marathi question/connector stop words
    "चे", "चा", "ची", "च्या", "ला", "ते", "का", "होते", "होतो", "होता", "होती",
    "आहे", "आहेत", "नाही", "लगेच", "प्रमाणे", "पर्यंत", "पर्यन्त", "त्याचे",
    "त्याची", "त्याचा", "त्यांच्या", "याचे", "याची", "असल्यास", "झाल्यास",
    "तर", "आणि", "व", "किंवा", "मध्ये", "वर", "साठी", "काय", "कसे", "कधी",
]);

/**
 * Searches extracted page texts for a query string (supports natural questions)
 * and returns matching pages ranked by keyword hits with snippets.
 */
export function searchPdfPages(pages: PdfPageText[], rawQuery: string): PageSearchMatch[] {
    const query = rawQuery.trim().toLowerCase();
    if (!query) return [];

    const allWords = Array.from(new Set(query.split(/\s+/).filter(Boolean)));
    const meaningfulTerms = allWords.filter((w) => w.length > 1 && !STOP_WORDS.has(w));
    const terms = meaningfulTerms.length > 0 ? meaningfulTerms : allWords;

    const scored: { match: PageSearchMatch; score: number }[] = [];

    for (const page of pages) {
        const text = page.text || "";
        const lower = text.toLowerCase();

        let hitCount = 0;
        let firstIdx = -1;

        for (const t of terms) {
            const idx = lower.indexOf(t);
            if (idx !== -1) {
                hitCount++;
                if (firstIdx === -1 || idx < firstIdx) {
                    firstIdx = idx;
                }
            }
        }

        if (hitCount === 0) continue;

        const exactPhraseBoost = lower.includes(query) ? 100 : 0;
        const start = Math.max(0, firstIdx - 80);
        const end = Math.min(text.length, firstIdx + 180);
        const prefix = start > 0 ? "..." : "";
        const suffix = end < text.length ? "..." : "";

        scored.push({
            score: exactPhraseBoost + hitCount * 10,
            match: {
                pageNumber: page.pageNumber,
                snippet: `${prefix}${text.slice(start, end)}${suffix}`,
            },
        });
    }

    scored.sort((a, b) => b.score - a.score || a.match.pageNumber - b.match.pageNumber);
    return scored.map((s) => s.match);
}

export function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
