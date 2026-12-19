"use client";

import React, { useEffect } from "react";
import { Capacitor } from "@capacitor/core";

declare global {
    interface Window {
        adsbygoogle?: unknown[];
    }
}

interface AdBannerProps {
    slot?: string;
    className?: string;
}

export function AdBanner({ slot, className = "" }: AdBannerProps) {
    const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || "ca-pub-5109644101654434";
    const adSlot = slot || process.env.NEXT_PUBLIC_ADSENSE_SLOT;

    const isNative = typeof window !== "undefined" && Capacitor.isNativePlatform();

    useEffect(() => {
        if (isNative || !client || !adSlot) return;
        try {
            (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch (err) {
            console.warn("AdSense push notice:", err);
        }
    }, [isNative, client, adSlot]);

    if (isNative || !client || !adSlot) {
        return null;
    }

    return (
        <div className={`w-full flex justify-center py-3 px-4 ${className}`}>
            <ins
                className="adsbygoogle block w-full max-w-[970px]"
                style={{ display: "block" }}
                data-ad-client={client}
                data-ad-slot={adSlot}
                data-ad-format="auto"
                data-full-width-responsive="true"
            />
        </div>
    );
}
