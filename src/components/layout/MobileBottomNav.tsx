"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    Home,
    Calculator,
    FileText,
    Landmark,
    HeartPulse,
    LayoutGrid,
    TrendingUp,
    Coins,
    PiggyBank,
    Building,
    BookOpenCheck,
    X
} from "lucide-react";

const PRIMARY_TABS = [
    { name: "Home", path: "/", icon: Home },
    { name: "Payslip", path: "/payslip", icon: Calculator },
    { name: "Arrears", path: "/arrears", icon: FileText },
    { name: "Pension", path: "/pension", icon: Landmark },
    { name: "Medical", path: "/medical", icon: HeartPulse }
];

const MORE_TOOLS = [
    { name: "GR & Rule Finder", path: "/gr-finder", icon: BookOpenCheck, color: "bg-indigo-600" },
    { name: "Pay Scale", path: "/payscale", icon: TrendingUp, color: "bg-amber-500" },
    { name: "SIP", path: "/financial/sip", icon: Coins, color: "bg-cyan-500" },
    { name: "Fixed Deposit", path: "/financial/fd", icon: PiggyBank, color: "bg-teal-500" },
    { name: "Loan EMI", path: "/financial/loan", icon: Building, color: "bg-fuchsia-500" }
];

export function MobileBottomNav() {
    const pathname = usePathname();
    const [showMore, setShowMore] = useState(false);

    return (
        <>
            {/* Quick More Tools Sheet */}
            {showMore && (
                <div
                    className="md:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end"
                    onClick={() => setShowMore(false)}
                >
                    <div
                        className="w-full bg-white rounded-t-3xl p-5 pb-8 shadow-2xl border-t border-slate-200 animate-in slide-in-from-bottom duration-200"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-extrabold text-base text-slate-800">More Calculators</h3>
                            <button
                                type="button"
                                onClick={() => setShowMore(false)}
                                className="p-1.5 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            {MORE_TOOLS.map((tool) => {
                                const Icon = tool.icon;
                                const isActive = pathname === tool.path;
                                return (
                                    <Link
                                        key={tool.path}
                                        href={tool.path}
                                        onClick={() => setShowMore(false)}
                                        className={`flex items-center gap-3 p-3 rounded-2xl border transition-all ${
                                            isActive
                                                ? "bg-indigo-50 border-indigo-300 text-indigo-700"
                                                : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                                        }`}
                                    >
                                        <div className={`w-9 h-9 rounded-xl ${tool.color} text-white flex items-center justify-center shadow-sm`}>
                                            <Icon size={18} />
                                        </div>
                                        <span className="font-bold text-sm">{tool.name}</span>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            {/* Sticky Bottom Bar (Mobile / APK) */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] px-1 pb-safe">
                <div className="grid grid-cols-6 items-center h-16">
                    {PRIMARY_TABS.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = pathname === tab.path;
                        return (
                            <Link
                                key={tab.path}
                                href={tab.path}
                                className={`flex flex-col items-center justify-center gap-1 py-1 rounded-xl transition-colors ${
                                    isActive
                                        ? "text-indigo-600 font-bold"
                                        : "text-slate-500 hover:text-slate-800 font-medium"
                                }`}
                            >
                                <div
                                    className={`p-1.5 rounded-xl transition-colors ${
                                        isActive ? "bg-indigo-50 text-indigo-600" : ""
                                    }`}
                                >
                                    <Icon size={19} strokeWidth={isActive ? 2.4 : 1.8} />
                                </div>
                                <span className="text-[10px] leading-none">{tab.name}</span>
                            </Link>
                        );
                    })}

                    <button
                        type="button"
                        onClick={() => setShowMore(true)}
                        className={`flex flex-col items-center justify-center gap-1 py-1 rounded-xl transition-colors cursor-pointer ${
                            MORE_TOOLS.some((t) => t.path === pathname)
                                ? "text-indigo-600 font-bold"
                                : "text-slate-500 hover:text-slate-800 font-medium"
                        }`}
                    >
                        <div className="p-1.5 rounded-xl">
                            <LayoutGrid size={19} strokeWidth={1.8} />
                        </div>
                        <span className="text-[10px] leading-none">More</span>
                    </button>
                </div>
            </nav>
        </>
    );
}
