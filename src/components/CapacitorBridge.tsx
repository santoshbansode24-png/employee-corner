"use client";

import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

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

export function CapacitorBridge() {
    useEffect(() => {
        if (!Capacitor.isNativePlatform()) return;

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
            if (!href.startsWith("blob:") && !downloadName) return;

            if (href.startsWith("blob:")) {
                e.preventDefault();
                e.stopPropagation();
                try {
                    const response = await fetch(href);
                    const blob = await response.blob();
                    const base64Data = await blobToBase64(blob);
                    const fileName = (downloadName || `Employee_Corner_${Date.now()}.pdf`).replace(/[^a-zA-Z0-9._-]/g, "_");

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
                } catch (err) {
                    console.error("Capacitor native file save error:", err);
                    alert("Could not save file on device. Please try again.");
                }
            }
        };

        document.addEventListener("click", handleAnchorClick, true);

        return () => {
            document.removeEventListener("click", handleAnchorClick, true);
            backListenerPromise.then((handle) => handle.remove()).catch(() => {});
        };
    }, []);

    return null;
}
