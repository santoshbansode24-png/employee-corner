"use client";

import React from "react";
import Link from "next/link";

export function SiteFooter() {
    return (
        <footer className="border-t border-slate-200 bg-white/80 mt-8 py-5 px-4 sm:px-6 text-center text-xs text-slate-500">
            <div className="max-w-6xl mx-auto space-y-2.5">
                <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 font-semibold text-slate-600">
                    <Link href="/about" className="hover:text-blue-600 transition-colors">
                        About Us
                    </Link>
                    <Link href="/contact" className="hover:text-blue-600 transition-colors">
                        Contact Us
                    </Link>
                    <Link href="/privacy-policy" className="hover:text-blue-600 transition-colors">
                        Privacy Policy
                    </Link>
                    <Link href="/disclaimer" className="hover:text-blue-600 transition-colors">
                        Disclaimer
                    </Link>
                    <Link href="/terms" className="hover:text-blue-600 transition-colors">
                        Terms &amp; Conditions
                    </Link>
                </div>
                <p className="text-[11px] text-slate-400">
                    Employee Corner 2.0 is an independent calculation utility and is not an official government portal. Verify final figures with official DDO/Treasury records.
                </p>
            </div>
        </footer>
    );
}
