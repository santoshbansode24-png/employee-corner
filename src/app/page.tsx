"use client";

import React from "react";
import Link from "next/link";
import {
    Calculator,
    FileText,
    TrendingUp,
    Landmark,
    Coins,
    Building,
    HeartPulse,
    PiggyBank,
    Sparkles,
    BookOpenCheck
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { TargetedOffers } from "@/components/ads/TargetedOffers";

interface ToolItem {
    name: string;
    path: string;
    icon: React.ElementType;
    badge: string;
    iconBg: string;
    cardBg: string;
    badgeStyle: string;
    glow: string;
}

const ALL_TOOLS: ToolItem[] = [
    {
        name: "Payslip Calculator",
        path: "/payslip",
        icon: Calculator,
        badge: "Salary",
        iconBg: "bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-600 shadow-blue-500/40",
        cardBg: "bg-gradient-to-br from-blue-100/90 via-sky-50 to-indigo-100/90 border-blue-200/90",
        badgeStyle: "bg-white/85 text-blue-700 border-blue-200/80",
        glow: "shadow-[0_8px_20px_-6px_rgba(59,130,246,0.28)] hover:shadow-[0_12px_26px_-6px_rgba(59,130,246,0.4)]"
    },
    {
        name: "Arrears Statement",
        path: "/arrears",
        icon: FileText,
        badge: "7th CPC",
        iconBg: "bg-gradient-to-br from-emerald-500 via-teal-500 to-emerald-600 shadow-emerald-500/40",
        cardBg: "bg-gradient-to-br from-emerald-100/90 via-teal-50 to-green-100/90 border-emerald-200/90",
        badgeStyle: "bg-white/85 text-emerald-700 border-emerald-200/80",
        glow: "shadow-[0_8px_20px_-6px_rgba(16,185,129,0.28)] hover:shadow-[0_12px_26px_-6px_rgba(16,185,129,0.4)]"
    },
    {
        name: "Pension Calculator",
        path: "/pension",
        icon: Landmark,
        badge: "Retirement",
        iconBg: "bg-gradient-to-br from-violet-500 via-purple-600 to-indigo-600 shadow-violet-500/40",
        cardBg: "bg-gradient-to-br from-violet-100/90 via-purple-50 to-indigo-100/90 border-violet-200/90",
        badgeStyle: "bg-white/85 text-violet-700 border-violet-200/80",
        glow: "shadow-[0_8px_20px_-6px_rgba(139,92,246,0.28)] hover:shadow-[0_12px_26px_-6px_rgba(139,92,246,0.4)]"
    },
    {
        name: "Medical Bill",
        path: "/medical",
        icon: HeartPulse,
        badge: "Claims",
        iconBg: "bg-gradient-to-br from-rose-500 via-pink-500 to-rose-600 shadow-rose-500/40",
        cardBg: "bg-gradient-to-br from-rose-100/90 via-pink-50 to-rose-100/90 border-rose-200/90",
        badgeStyle: "bg-white/85 text-rose-700 border-rose-200/80",
        glow: "shadow-[0_8px_20px_-6px_rgba(244,63,94,0.28)] hover:shadow-[0_12px_26px_-6px_rgba(244,63,94,0.4)]"
    },
    {
        name: "Pay Scale Viewer",
        path: "/payscale",
        icon: TrendingUp,
        badge: "Matrix",
        iconBg: "bg-gradient-to-br from-amber-500 via-orange-500 to-amber-600 shadow-amber-500/40",
        cardBg: "bg-gradient-to-br from-amber-100/90 via-orange-50 to-yellow-100/90 border-amber-200/90",
        badgeStyle: "bg-white/85 text-amber-700 border-amber-200/80",
        glow: "shadow-[0_8px_20px_-6px_rgba(245,158,11,0.28)] hover:shadow-[0_12px_26px_-6px_rgba(245,158,11,0.4)]"
    },
    {
        name: "नियमकोश (NiyamKosh)",
        path: "/gr-finder",
        icon: BookOpenCheck,
        badge: "★ मुख्य फीचर",
        iconBg: "bg-gradient-to-br from-indigo-500 via-blue-600 to-violet-600 shadow-indigo-500/40",
        cardBg: "bg-gradient-to-br from-indigo-100/90 via-blue-50 to-violet-100/90 border-indigo-300",
        badgeStyle: "bg-indigo-600 text-white border-indigo-700 shadow-xs",
        glow: "shadow-[0_8px_20px_-6px_rgba(99,102,241,0.35)] hover:shadow-[0_12px_26px_-6px_rgba(99,102,241,0.48)]"
    },
    {
        name: "SIP Calculator",
        path: "/financial/sip",
        icon: Coins,
        badge: "Invest",
        iconBg: "bg-gradient-to-br from-cyan-500 via-sky-500 to-blue-600 shadow-cyan-500/40",
        cardBg: "bg-gradient-to-br from-cyan-100/90 via-sky-50 to-blue-100/90 border-cyan-200/90",
        badgeStyle: "bg-white/85 text-cyan-700 border-cyan-200/80",
        glow: "shadow-[0_8px_20px_-6px_rgba(6,182,212,0.28)] hover:shadow-[0_12px_26px_-6px_rgba(6,182,212,0.4)]"
    },
    {
        name: "Fixed Deposit",
        path: "/financial/fd",
        icon: PiggyBank,
        badge: "Savings",
        iconBg: "bg-gradient-to-br from-teal-500 via-emerald-500 to-green-600 shadow-teal-500/40",
        cardBg: "bg-gradient-to-br from-teal-100/90 via-emerald-50 to-green-100/90 border-teal-200/90",
        badgeStyle: "bg-white/85 text-teal-700 border-teal-200/80",
        glow: "shadow-[0_8px_20px_-6px_rgba(20,184,166,0.28)] hover:shadow-[0_12px_26px_-6px_rgba(20,184,166,0.4)]"
    },
    {
        name: "Loan EMI",
        path: "/financial/loan",
        icon: Building,
        badge: "Loans",
        iconBg: "bg-gradient-to-br from-fuchsia-500 via-purple-500 to-pink-600 shadow-fuchsia-500/40",
        cardBg: "bg-gradient-to-br from-fuchsia-100/90 via-pink-50 to-purple-100/90 border-fuchsia-200/90",
        badgeStyle: "bg-white/85 text-fuchsia-700 border-fuchsia-200/80",
        glow: "shadow-[0_8px_20px_-6px_rgba(217,70,239,0.28)] hover:shadow-[0_12px_26px_-6px_rgba(217,70,239,0.4)]"
    }
];

export default function Dashboard() {
    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 via-blue-50/30 to-slate-50 font-sans relative">
            <div className="px-3.5 pt-3 pb-6 sm:px-6 sm:pt-5 sm:pb-8 lg:px-8">
                <div className="w-full max-w-[1400px] mx-auto space-y-4 sm:space-y-5">

                    {/* Glossy Compact Brand Header */}
                    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 px-4 py-3 sm:px-6 sm:py-3.5 shadow-[0_10px_25px_-8px_rgba(37,99,235,0.45)] border border-white/25">
                        {/* Glossy top sheen */}
                        <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent pointer-events-none" />
                        <div className="relative z-10 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 sm:gap-3">
                                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/20 border border-white/35 flex items-center justify-center text-white shadow-inner shrink-0">
                                    <Sparkles size={18} strokeWidth={2.2} />
                                </div>
                                <div>
                                    <h1 className="text-base sm:text-xl font-black tracking-tight text-white drop-shadow-xs">
                                        Welcome to the Faster, Smoother Employee Corner 2.0
                                    </h1>
                                    <p className="text-[11px] sm:text-xs text-blue-100 font-medium leading-snug">
                                        Instant calculations, seamless PDF payslips, and zero wait times—right in your browser. Everything works faster and more reliably than ever, with no lag or errors.
                                    </p>
                                </div>
                            </div>
                            <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/20 text-white border border-white/30 shrink-0">
                                2.0
                            </span>
                        </div>
                    </div>

                    {/* Glossy Colorful Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                        {ALL_TOOLS.map((tool) => {
                            const IconComponent = tool.icon;
                            return (
                                <Link
                                    key={tool.path}
                                    href={tool.path}
                                    className="group block h-full cursor-pointer touch-manipulation select-none"
                                >
                                    <Card
                                        className={`h-full border ${tool.cardBg} ${tool.glow} transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.97] rounded-2xl overflow-hidden relative`}
                                    >
                                        {/* Glossy glass highlight */}
                                        <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/65 via-white/20 to-transparent pointer-events-none" />
                                        <CardContent className="p-3.5 sm:p-5 flex flex-col justify-between h-full gap-3.5 sm:gap-4 relative z-10">
                                            <div className="flex items-start justify-between gap-2">
                                                <div
                                                    className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl ${tool.iconBg} shadow-md text-white flex items-center justify-center ring-1 ring-white/40 group-hover:scale-105 transition-transform duration-200 shrink-0 relative overflow-hidden`}
                                                >
                                                    <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent pointer-events-none" />
                                                    <IconComponent size={20} strokeWidth={2.1} className="relative z-10" />
                                                </div>
                                                <span
                                                    className={`text-[10px] sm:text-xs font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border shadow-2xs ${tool.badgeStyle} shrink-0`}
                                                >
                                                    {tool.badge}
                                                </span>
                                            </div>

                                            <h3 className="font-extrabold text-sm sm:text-base text-slate-800 leading-snug tracking-tight">
                                                {tool.name}
                                            </h3>
                                        </CardContent>
                                    </Card>
                                </Link>
                            );
                        })}
                    </div>

                    {/* Targeted Partner Resources (renders when configured) */}
                    <TargetedOffers context="home" />

                    {/* Employee Guide & FAQ Section (Helpful Content for Users & SEO) */}
                    <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-7 space-y-5">
                        <div className="space-y-1">
                            <h2 className="text-base sm:text-lg font-extrabold text-slate-800">
                                Built for Maharashtra Government Employees &amp; Pensioners
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                Calculate accurate 7th Pay Commission salaries, multi-year Due vs. Drawn arrears statements,
                                retirement pension &amp; commutation benefits, and medical reimbursement Form C/D claims in seconds.
                                Every calculation runs directly in your browser—no login required and your personal salary figures are never stored on any server.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4 space-y-1">
                                <h3 className="text-sm font-bold text-slate-800">Is my salary data safe and private?</h3>
                                <p className="text-xs text-slate-600 leading-relaxed">
                                    Yes. All Payslip, Arrears, Pension, and Medical Bill calculations and PDF downloads are generated locally inside your browser. Your data never leaves your device.
                                </p>
                            </div>
                            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4 space-y-1">
                                <h3 className="text-sm font-bold text-slate-800">Does Arrears support 6th &amp; 7th Pay DA/HRA rules?</h3>
                                <p className="text-xs text-slate-600 leading-relaxed">
                                    Yes. Maharashtra DA rates and X/Y/Z city HRA slabs are applied automatically by month, including promotion overrides, increment pause, and instant A3 PDF export.
                                </p>
                            </div>
                            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4 space-y-1">
                                <h3 className="text-sm font-bold text-slate-800">What is NiyamKosh (Rule &amp; Document Finder)?</h3>
                                <p className="text-xs text-slate-600 leading-relaxed">
                                    Upload your service rulebooks or important PDFs and ask questions in Marathi or English to get exact answers with page numbers and 1-click PDF downloads.
                                </p>
                            </div>
                            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4 space-y-1">
                                <h3 className="text-sm font-bold text-slate-800">Is this an official Maharashtra Government portal?</h3>
                                <p className="text-xs text-slate-600 leading-relaxed">
                                    No. Employee Corner is an independent, free calculation utility. Always verify final figures with your DDO, Treasury, or official Government Resolutions (GRs).
                                </p>
                            </div>
                        </div>
                    </section>

                </div>
            </div>
        </div>
    );
}
