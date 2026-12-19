"use client";

import React from "react";
import { ExternalLink, Sparkles } from "lucide-react";
import { AffiliateContext, getOffersForContext } from "@/lib/affiliates";

interface TargetedOffersProps {
    context: AffiliateContext;
    className?: string;
}

export function TargetedOffers({ context, className = "" }: TargetedOffersProps) {
    const offers = getOffersForContext(context);

    if (offers.length === 0) {
        return null;
    }

    return (
        <section
            aria-label="Recommended Partner Resources"
            className={`w-full rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/60 via-white to-blue-50/60 p-4 sm:p-5 shadow-xs space-y-3 ${className}`}
        >
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
                        <Sparkles size={13} />
                    </span>
                    <h3 className="text-sm font-extrabold text-slate-800">
                        Recommended Tools &amp; Partner Offers
                    </h3>
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Sponsored • Affiliate Links
                </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {offers.map((offer) => (
                    <a
                        key={offer.id}
                        href={offer.url}
                        target="_blank"
                        rel="sponsored noopener noreferrer"
                        className="group flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-3.5 hover:border-indigo-300 hover:shadow-md transition-all"
                    >
                        <div className="space-y-1.5">
                            <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                                {offer.badge}
                            </span>
                            <h4 className="text-sm font-bold text-slate-800 group-hover:text-indigo-700 leading-snug">
                                {offer.title}
                            </h4>
                            <p className="text-xs text-slate-500 leading-relaxed">
                                {offer.subtitle}
                            </p>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-indigo-600">
                            <span>{offer.ctaText}</span>
                            <ExternalLink size={13} className="group-hover:translate-x-0.5 transition-transform" />
                        </div>
                    </a>
                ))}
            </div>
        </section>
    );
}
