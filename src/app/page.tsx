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
    PiggyBank
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface ToolItem {
    name: string;
    path: string;
    icon: React.ElementType;
    badge: string;
    iconBg: string;
    cardBg: string;
    badgeStyle: string;
}

const ALL_TOOLS: ToolItem[] = [
    {
        name: "Payslip Calculator",
        path: "/payslip",
        icon: Calculator,
        badge: "Salary",
        iconBg: "bg-gradient-to-br from-blue-500 to-indigo-600",
        cardBg: "bg-gradient-to-br from-blue-50 via-blue-100/70 to-indigo-100/80 border-blue-200/90 hover:border-blue-400",
        badgeStyle: "bg-white/90 text-blue-700 border-blue-200"
    },
    {
        name: "Arrears Statement",
        path: "/arrears",
        icon: FileText,
        badge: "7th CPC",
        iconBg: "bg-gradient-to-br from-emerald-500 to-teal-600",
        cardBg: "bg-gradient-to-br from-emerald-50 via-emerald-100/70 to-teal-100/80 border-emerald-200/90 hover:border-emerald-400",
        badgeStyle: "bg-white/90 text-emerald-700 border-emerald-200"
    },
    {
        name: "Pension Calculator",
        path: "/pension",
        icon: Landmark,
        badge: "Retirement",
        iconBg: "bg-gradient-to-br from-violet-500 to-purple-600",
        cardBg: "bg-gradient-to-br from-violet-50 via-purple-100/70 to-indigo-100/80 border-violet-200/90 hover:border-violet-400",
        badgeStyle: "bg-white/90 text-violet-700 border-violet-200"
    },
    {
        name: "Medical Bill",
        path: "/medical",
        icon: HeartPulse,
        badge: "Claims",
        iconBg: "bg-gradient-to-br from-rose-500 to-pink-600",
        cardBg: "bg-gradient-to-br from-rose-50 via-pink-100/70 to-rose-100/80 border-rose-200/90 hover:border-rose-400",
        badgeStyle: "bg-white/90 text-rose-700 border-rose-200"
    },
    {
        name: "Pay Scale Viewer",
        path: "/payscale",
        icon: TrendingUp,
        badge: "Matrix",
        iconBg: "bg-gradient-to-br from-amber-500 to-orange-600",
        cardBg: "bg-gradient-to-br from-amber-50 via-orange-100/70 to-amber-100/80 border-amber-200/90 hover:border-amber-400",
        badgeStyle: "bg-white/90 text-amber-700 border-amber-200"
    },
    {
        name: "SIP Calculator",
        path: "/financial/sip",
        icon: Coins,
        badge: "Invest",
        iconBg: "bg-gradient-to-br from-cyan-500 to-sky-600",
        cardBg: "bg-gradient-to-br from-cyan-50 via-sky-100/70 to-blue-100/80 border-cyan-200/90 hover:border-cyan-400",
        badgeStyle: "bg-white/90 text-cyan-700 border-cyan-200"
    },
    {
        name: "Fixed Deposit",
        path: "/financial/fd",
        icon: PiggyBank,
        badge: "Savings",
        iconBg: "bg-gradient-to-br from-teal-500 to-green-600",
        cardBg: "bg-gradient-to-br from-teal-50 via-emerald-100/70 to-green-100/80 border-teal-200/90 hover:border-teal-400",
        badgeStyle: "bg-white/90 text-teal-700 border-teal-200"
    },
    {
        name: "Loan EMI",
        path: "/financial/loan",
        icon: Building,
        badge: "Loans",
        iconBg: "bg-gradient-to-br from-fuchsia-500 to-purple-600",
        cardBg: "bg-gradient-to-br from-fuchsia-50 via-purple-100/70 to-pink-100/80 border-fuchsia-200/90 hover:border-fuchsia-400",
        badgeStyle: "bg-white/90 text-fuchsia-700 border-fuchsia-200"
    }
];

export default function Dashboard() {
    return (
        <div className="min-h-screen bg-slate-50 font-sans relative pb-12">
            <div className="p-3.5 sm:p-6 lg:p-8">
                <div className="w-full max-w-[1400px] mx-auto animate-in slide-in-from-bottom-4 duration-500 fade-in">
                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                        {ALL_TOOLS.map((tool) => {
                            const IconComponent = tool.icon;
                            return (
                                <Link
                                    key={tool.path}
                                    href={tool.path}
                                    className="group block h-full cursor-pointer"
                                >
                                    <Card
                                        className={`h-full border ${tool.cardBg} shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 rounded-2xl overflow-hidden`}
                                    >
                                        <CardContent className="p-4 sm:p-5 flex flex-col justify-between h-full gap-4">
                                            <div className="flex items-start justify-between gap-2">
                                                <div
                                                    className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl ${tool.iconBg} text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-200 shrink-0`}
                                                >
                                                    <IconComponent size={22} strokeWidth={2} />
                                                </div>
                                                <span
                                                    className={`text-[10px] sm:text-xs font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border ${tool.badgeStyle} shrink-0`}
                                                >
                                                    {tool.badge}
                                                </span>
                                            </div>

                                            <h3 className="font-extrabold text-sm sm:text-lg text-slate-800 leading-snug tracking-tight">
                                                {tool.name}
                                            </h3>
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
