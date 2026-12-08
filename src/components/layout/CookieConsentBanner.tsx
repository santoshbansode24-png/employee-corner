"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Capacitor } from "@capacitor/core";
import { Cookie } from "lucide-react";

const CONSENT_KEY = "ec_cookie_consent_v1";

export function CookieConsentBanner() {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (Capacitor.isNativePlatform()) return;
        try {
            const saved = localStorage.getItem(CONSENT_KEY);
            if (!saved) {
                setVisible(true);
            }
        } catch {
            // Ignore storage access errors in restricted browsers
        }
    }, []);

    const handleAccept = () => {
        try {
            localStorage.setItem(CONSENT_KEY, "accepted");
        } catch {
            // Ignore storage errors
        }
        setVisible(false);
    };

    if (!visible) return null;

    return (
        <div className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-5 sm:max-w-md z-50 bg-slate-900/95 backdrop-blur-md text-white rounded-2xl p-4 shadow-2xl border border-slate-700/80 animate-in slide-in-from-bottom-4 duration-300">
            <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-300 flex items-center justify-center shrink-0 mt-0.5">
                    <Cookie size={18} />
                </div>
                <div className="space-y-2.5 text-xs leading-relaxed text-slate-200">
                    <p>
                        We use cookies and Google advertising services (AdSense) to improve your experience and serve
                        relevant ads. By continuing, you agree to our{" "}
                        <Link href="/privacy-policy" className="text-blue-300 underline font-semibold">
                            Privacy Policy
                        </Link>
                        .
                    </p>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleAccept}
                            className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-colors cursor-pointer"
                        >
                            Accept &amp; Continue
                        </button>
                        <Link
                            href="/privacy-policy"
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors"
                        >
                            Learn More
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
