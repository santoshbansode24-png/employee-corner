"use client";

import type { PdfPageText } from "./pdf-tools";

const DB_NAME = "employee_corner_local_pdfs";
const DB_VERSION = 1;
const STORE_NAME = "documents";

export interface DevicePdfRecord {
    id: string;
    title: string;
    category: string;
    fileName: string;
    fileSize: number;
    pageCount: number;
    pages: PdfPageText[];
    pdfBlob: Blob;
    createdAt: string;
}

export type DevicePdfSummary = Omit<DevicePdfRecord, "pdfBlob">;

function openDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        if (typeof indexedDB === "undefined") {
            reject(new Error("IndexedDB is not supported in this browser."));
            return;
        }
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: "id" });
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error("Failed to open local PDF database."));
    });
}

export async function saveDevicePdf(record: DevicePdfRecord): Promise<void> {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => {
            db.close();
            resolve();
        };
        tx.onerror = () => {
            db.close();
            reject(tx.error || new Error("Failed to save PDF on device."));
        };
    });
}

export async function listDevicePdfs(): Promise<DevicePdfSummary[]> {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => {
            const rows = (req.result as DevicePdfRecord[]) || [];
            const summaries: DevicePdfSummary[] = rows
                .map(({ pdfBlob: _blob, ...rest }) => rest)
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            db.close();
            resolve(summaries);
        };
        req.onerror = () => {
            db.close();
            reject(req.error || new Error("Failed to read local PDFs."));
        };
    });
}

export async function getDevicePdfBlob(id: string): Promise<Blob | null> {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = () => {
            const row = req.result as DevicePdfRecord | undefined;
            db.close();
            resolve(row?.pdfBlob || null);
        };
        req.onerror = () => {
            db.close();
            reject(req.error || new Error("Failed to load local PDF."));
        };
    });
}

export async function updateDevicePdfPages(id: string, pages: PdfPageText[]): Promise<void> {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        const getReq = store.get(id);
        getReq.onsuccess = () => {
            const row = getReq.result as DevicePdfRecord | undefined;
            if (row) {
                row.pages = pages;
                store.put(row);
            }
        };
        tx.oncomplete = () => {
            db.close();
            resolve();
        };
        tx.onerror = () => {
            db.close();
            reject(tx.error || new Error("Failed to update local PDF text."));
        };
    });
}

export async function deleteDevicePdf(id: string): Promise<void> {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => {
            db.close();
            resolve();
        };
        tx.onerror = () => {
            db.close();
            reject(tx.error || new Error("Failed to delete local PDF."));
        };
    });
}
