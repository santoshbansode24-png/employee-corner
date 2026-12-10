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

/**
 * Searches extracted page texts for a query string and returns matching pages with snippets.
 */
export function searchPdfPages(pages: PdfPageText[], rawQuery: string): PageSearchMatch[] {
    const query = rawQuery.trim().toLowerCase();
    if (!query) return [];

    const terms = query.split(/\s+/).filter(Boolean);
    const matches: PageSearchMatch[] = [];

    for (const page of pages) {
        const text = page.text || "";
        const lower = text.toLowerCase();

        // Match if full phrase or all terms appear on the page
        const allTermsFound = terms.every((t) => lower.includes(t));
        if (!allTermsFound) continue;

        let idx = lower.indexOf(query);
        if (idx === -1) {
            idx = lower.indexOf(terms[0]);
        }

        const start = Math.max(0, idx - 80);
        const end = Math.min(text.length, idx + 180);
        const prefix = start > 0 ? "..." : "";
        const suffix = end < text.length ? "..." : "";

        matches.push({
            pageNumber: page.pageNumber,
            snippet: `${prefix}${text.slice(start, end)}${suffix}`,
        });
    }

    return matches;
}

export function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
