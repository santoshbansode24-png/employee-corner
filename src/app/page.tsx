"use client";

import React, { useState } from "react";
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
    ArrowRight,
    Sparkles
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

type CategoryFilter = "All" | "Employee" | "Financial" | "Utility";

interface ToolItem {
    name: string;
    marathi: string;
    path: string;
    icon: React.ElementType;
    desc: string;
    category: Exclude<CategoryFilter, "All">;
    badge: string;
    gradient: string;
    cardBg: string;
    cardBorder: string;
    textColor: string;
    shadowColor: string;
}

const ALL_TOOLS: ToolItem[] = [
    {
        name: "Payslip Calculator",
        marathi: "वेतन चिठ्ठी",
        path: "/payslip",
        icon: Calculator,
        desc: "Monthly salary slip & PDF",
        category: "Employee",
        badge: "Salary",
        gradient: "from-blue-500 to-indigo-600",
        cardBg: "bg-gradient-to-br from-white via-blue-50/40 to-indigo-50/70",
        cardBorder: "border-blue-200/80 hover:border-blue-400",
        textColor: "text-blue-700",
        shadowColor: "hover:shadow-blue-500/15"
    },
    {
        name: "Arrears Statement",
        marathi: "थकबाकी विवरणपत्र",
        path: "/arrears",
        icon: FileText,
        desc: "7th CPC Due vs Drawn PDF",
        category: "Employee",
        badge: "7th CPC",
        gradient: "from-emerald-500 to-teal-600",
        cardBg: "bg-gradient-to-br from-white via-emerald-50/40 to-teal-50/70",
        cardBorder: "border-emerald-200/80 hover:border-emerald-400",
        textColor: "text-emerald-700",
        shadowColor: "hover:shadow-emerald-500/15"
    },
    {
        name: "Pension Calculator",
        marathi: "निवृत्तीवेतन व उपदान",
        path: "/pension",
        icon: Landmark,
        desc: "Pension, CVP, DCRG & Leave",
        category: "Employee",
        badge: "Retirement",
        gradient: "from-violet-500 to-purple-600",
        cardBg: "bg-gradient-to-br from-white via-violet-50/40 to-purple-50/70",
        cardBorder: "border-violet-200/80 hover:border-violet-400",
        textColor: "text-violet-700",
        shadowColor: "hover:shadow-violet-500/15"
    },
    {
        name: "Medical Bill",
        marathi: "वैद्यकीय प्रतिपूर्ती",
        path: "/medical",
        icon: HeartPulse,
        desc: "Form C, D & Reimbursement PDF",
        category: "Utility",
        badge: "Claims",
        gradient: "from-rose-500 to-pink-600",
        cardBg: "bg-gradient-to-br from-white via-rose-50/40 to-pink-50/70",
        cardBorder: "border-rose-200/80 hover:border-rose-400",
        textColor: "text-rose-700",
        shadowColor: "hover:shadow-rose-500/15"
    },
    {
        name: "Pay Scale Viewer",
        marathi: "वेतन श्रेणी तक्ता",
        path: "/payscale",
        icon: TrendingUp,
        desc: "7th CPC Pay Matrix S1–S30",
        category: "Employee",
        badge: "Matrix",
        gradient: "from-amber-500 to-orange-600",
        cardBg: "bg-gradient-to-br from-white via-amber-50/40 to-orange-50/70",
        cardBorder: "border-amber-200/80 hover:border-amber-400",
        textColor: "text-amber-700",
        shadowColor: "hover:shadow-amber-500/15"
    },
    {
        name: "SIP Calculator",
        marathi: "एसआयपी गुंतवणूक",
        path: "/financial/sip",
        icon: Coins,
        desc: "Mutual fund wealth planner",
        category: "Financial",
        badge: "Invest",
        gradient: "from-cyan-500 to-sky-600",
        cardBg: "bg-gradient-to-br from-white via-cyan-50/40 to-sky-50/70",
        cardBorder: "border-cyan-200/80 hover:border-cyan-400",
        textColor: "text-cyan-700",
        shadowColor: "hover:shadow-cyan-500/15"
    },
    {
        name: "Fixed Deposit",
        marathi: "मुदत ठेव (FD)",
        path: "/financial/fd",
        icon: PiggyBank,
        desc: "FD maturity & interest",
        category: "Financial",
        badge: "Savings",
        gradient: "from-teal-500 to-green-600",
        cardBg: "bg-gradient-to-br from-white via-teal-50/40 to-green-50/70",
        cardBorder: "border-teal-200/80 hover:border-teal-400",
        textColor: "text-teal-700",
        shadowColor: "hover:shadow-teal-500/15"
    },
    {
        name: "Loan EMI",
        marathi: "कर्ज व हप्ता (EMI)",
        path: "/financial/loan",
        icon: Building,
        desc: "EMI & loan eligibility",
        category: "Financial",
        badge: "Loans",
        gradient: "from-fuchsia-500 to-indigo-600",
        cardBg: "bg-gradient-to-br from-white via-fuchsia-50/40 to-indigo-50/70",
        cardBorder: "border-fuchsia-200/80 hover:border-fuchsia-400",
        textColor: "text-fuchsia-700",
        shadowColor: "hover:shadow-fuchsia-500/15"
    }
];

const FILTERS: { id: CategoryFilter; label: string }[] = [
    { id: "All", label: "All Features (8)" },
    { id: "Employee", label: "Employee Corner" },
    { id: "Utility", label: "Medical Claims" },
    { id: "Financial", label: "Financial Tools" }
];

export default function Dashboard() {
    const [activeFilter, setActiveFilter] = useState<CategoryFilter>("All");

    const filteredTools = activeFilter === "All"
        ? ALL_TOOLS
        : ALL_TOOLS.filter((t) => t.category === activeFilter);

    return (
        <div className="min-h-screen bg-slate-50/60 font-sans relative pb-12">
            {/* Soft colorful background aura */}
            <div className="absolute top-0 left-0 right-0 h-[420px] bg-gradient-to-br from-blue-100/50 via-purple-50/40 to-emerald-50/30 pointer-events-none -z-10" />

            <div className="p-4 sm:p-6 lg:p-10">
                <div className="w-full max-w-[1400px] mx-auto space-y-6 sm:space-y-8 animate-in slide-in-from-bottom-4 duration-500 fade-in">

                    {/* Compact Hero Banner */}
                    <div className="bg-gradient-to-r from-indigo-700 via-blue-700 to-indigo-800 rounded-2xl sm:rounded-3xl p-5 sm:p-8 text-white shadow-lg shadow-indigo-500/15 relative overflow-hidden">
                        <div className="absolute -right-12 -top-12 w-56 h-56 bg-white/10 rounded-full blur-2xl pointer-events-none" />
                        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="space-y-1.5">
                                <div className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold tracking-wide text-blue-100">
                                    <Sparkles size={13} />
                                    EMPLOYEE CORNER 2.0
                                </div>
                                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                                    Smart Government Toolkit
                                </h1>
                                <p className="text-xs sm:text-base text-blue-100/90 font-medium max-w-2xl">
                                    कर्मचारी कॉर्नर २.० • Instant Payslip, Arrears, Pension, Medical Claims & Financial Calculators
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Quick Filter Tabs */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                        {FILTERS.map((f) => (
                            <button
                                key={f.id}
                                type="button"
                                onClick={() => setActiveFilter(f.id)}
                                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer border ${
                                    activeFilter === f.id
                                        ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-500/20"
                                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                                }`}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>

                    {/* Unified Colorful Grid View of All Features */}
                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
                        {filteredTools.map((tool) => {
                            const IconComponent = tool.icon;
                            return (
                                <Link
                                    key={tool.path}
                                    href={tool.path}
                                    className="group block h-full cursor-pointer"
                                >
                                    <Card
                                        className={`h-full border-2 ${tool.cardBg} ${tool.cardBorder} shadow-sm ${tool.shadowColor} hover:shadow-xl transition-all duration-300 hover:-translate-y-1 rounded-2xl overflow-hidden`}
                                    >
                                        <CardContent className="p-4 sm:p-6 flex flex-col justify-between h-full gap-3 sm:gap-4">
                                            <div className="space-y-3">
                                                {/* Top row: Gradient Icon + Category Badge */}
                                                <div className="flex items-start justify-between gap-2">
                                                    <div
                                                        className={`w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-gradient-to-br ${tool.gradient} text-white flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-300`}
                                                    >
                                                        <IconComponent size={22} strokeWidth={2} />
                                                    </div>
                                                    <span
                                                        className={`text-[10px] sm:text-xs font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/80 border border-slate-200/70 ${tool.textColor}`}
                                                    >
                                                        {tool.badge}
                                                    </span>
                                                </div>

                                                {/* Title + Marathi + Description */}
                                                <div className="space-y-1">
                                                    <h3 className="font-extrabold text-sm sm:text-lg text-slate-800 leading-snug group-hover:text-indigo-700 transition-colors">
                                                        {tool.name}
                                                    </h3>
                                                    <p className={`text-[11px] sm:text-xs font-bold ${tool.textColor}`}>
                                                        {tool.marathi}
                                                    </p>
                                                    <p className="text-[11px] sm:text-sm text-slate-500 font-medium line-clamp-2 pt-0.5">
                                                        {tool.desc}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Footer action */}
                                            <div className={`flex items-center justify-between pt-2 border-t border-slate-200/60 text-xs sm:text-sm font-bold ${tool.textColor}`}>
                                                <span>Open Tool</span>
                                                <ArrowRight
                                                    size={16}
                                                    className="transition-transform duration-300 group-hover:translate-x-1"
                                                />
                                            </div>
                                        </CardContent>
                                    </Card>
                                </Link>
                            );
                        })}
                    </div>

                </div>
            </div>
        </div>
    );
}
