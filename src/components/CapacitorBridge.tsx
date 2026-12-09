"use client";

import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { AdMob, BannerAdSize, BannerAdPosition } from "@capacitor-community/admob";

function blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const result = reader.result as string;
            const base64 = result.includes(",") ? result.split(",")[1] : result;
            resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

async function saveAndShareBlobUrl(blobUrl: string, suggestedName?: string | null) {
    const response = await fetch(blobUrl);
    const blob = await response.blob();
    const base64Data = await blobToBase64(blob);
    const ext = blob.type.includes("wordprocessingml") ? "docx" : "pdf";
    const fileName = (suggestedName || `Employee_Corner_${Date.now()}.${ext}`).replace(/[^a-zA-Z0-9._-]/g, "_");

    const saved = await Filesystem.writeFile({
        path: fileName,
        data: base64Data,
        directory: Directory.Cache,
        recursive: true
    });

    await Share.share({
        title: fileName,
        text: "Generated from Employee Corner 2.0",
        url: saved.uri,
        dialogTitle: "Open or Save Document"
    });
}

export function CapacitorBridge() {
    useEffect(() => {
        if (!Capacitor.isNativePlatform()) return;

        // 0. Defer AdMob init so the app UI renders and becomes interactive immediately
        const admobBannerId = process.env.NEXT_PUBLIC_ADMOB_BANNER_ID;
        const isTesting = !admobBannerId;
        const admobTimer = setTimeout(async () => {
            try {
                await AdMob.initialize({
                    initializeForTesting: isTesting,
                });
                await AdMob.showBanner({
                    adId: admobBannerId || "ca-app-pub-3940256099942544/6300978111",
                    adSize: BannerAdSize.ADAPTIVE_BANNER,
                    position: BannerAdPosition.BOTTOM_CENTER,
                    margin: 0,
                    isTesting,
                });
            } catch (err) {
                console.warn("AdMob init/banner notice:", err);
            }
        }, 1500);

        // 1. Hardware Back Button support
        const backListenerPromise = CapApp.addListener("backButton", ({ canGoBack }) => {
            if (canGoBack && window.location.pathname !== "/") {
                window.history.back();
            } else {
                CapApp.exitApp();
            }
        });

        // 2. Intercept blob: <a download> clicks so PDF/DOCX downloads work natively on Android
        const handleAnchorClick = async (e: MouseEvent) => {
            const target = e.target as HTMLElement | null;
            const anchor = target?.closest("a") as HTMLAnchorElement | null;
            if (!anchor) return;

            const href = anchor.getAttribute("href") || "";
            const downloadName = anchor.getAttribute("download");
            if (!href.startsWith("blob:")) return;

            e.preventDefault();
            e.stopPropagation();
            try {
                await saveAndShareBlobUrl(href, downloadName);
            } catch (err) {
                console.error("Capacitor native file save error:", err);
                alert("Could not save file on device. Please try again.");
            }
        };

        // 3. Intercept window.open('blob:...') (e.g., Medical PDF Preview) on native Android
        const originalOpen = window.open.bind(window);
        window.open = ((url?: string | URL, target?: string, features?: string) => {
            const urlStr = url ? String(url) : "";
            if (urlStr.startsWith("blob:")) {
                saveAndShareBlobUrl(urlStr).catch((err) => {
                    console.error("Capacitor native preview error:", err);
                });
                return null;
            }
            return originalOpen(url, target, features);
        }) as typeof window.open;

        document.addEventListener("click", handleAnchorClick, true);

        return () => {
            clearTimeout(admobTimer);
            document.removeEventListener("click", handleAnchorClick, true);
            window.open = originalOpen;
            backListenerPromise.then((handle) => handle.remove()).catch(() => {});
        };
    }, []);

    return null;
}
