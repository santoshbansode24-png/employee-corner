"use client";

import React, { useState, useMemo } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { TrendingUp, Printer, CheckCircle2, X, Layers, Sparkles, ArrowRight, Table2, IndianRupee } from "lucide-react";

// Complete Maharashtra State 7th Pay Commission Matrix (S-1 to S-31)
const payMatrix: Record<number, { basePay: number; gradePay: string; cadre: string }> = {
    1: { basePay: 15000, gradePay: "1300", cadre: "Class 4 (Group D)" },
    2: { basePay: 15300, gradePay: "1400", cadre: "Class 4 (Group D)" },
    3: { basePay: 16600, gradePay: "1600", cadre: "Class 4 (Group D)" },
    4: { basePay: 17100, gradePay: "1650 & 1700", cadre: "Class 4 (Group D)" },
    5: { basePay: 18000, gradePay: "1800", cadre: "Class 4 (Group D)" },
    6: { basePay: 19900, gradePay: "1900", cadre: "Class 3 (Group C)" },
    7: { basePay: 21700, gradePay: "2000", cadre: "Class 3 (Group C)" },
    8: { basePay: 25500, gradePay: "2400", cadre: "Class 3 (Group C)" },
    9: { basePay: 26400, gradePay: "2500", cadre: "Class 3 (Group C)" },
    10: { basePay: 29200, gradePay: "2800", cadre: "Class 3 (Group C)" },
    11: { basePay: 30100, gradePay: "2900 & 3000", cadre: "Class 3 (Group C)" },
    12: { basePay: 32000, gradePay: "3500", cadre: "Class 3 (Group C)" },
    13: { basePay: 35400, gradePay: "4100 & 4200", cadre: "Class 3 (Group C)" },
    14: { basePay: 38600, gradePay: "4300", cadre: "Class 3 (Group C)" },
    15: { basePay: 41800, gradePay: "4400", cadre: "Class 3 (Group C)" },
    16: { basePay: 44900, gradePay: "4500 & 4600", cadre: "Class 2 (Group B)" },
    17: { basePay: 47600, gradePay: "4800", cadre: "Class 2 (Group B)" },
    18: { basePay: 49100, gradePay: "4900 & 5000", cadre: "Class 2 (Group B)" },
    19: { basePay: 55100, gradePay: "5000", cadre: "Class 2 (Group B)" },
    20: { basePay: 56100, gradePay: "5400", cadre: "Class 1 (Group A)" },
    21: { basePay: 63300, gradePay: "6000", cadre: "Class 1 (Group A)" },
    22: { basePay: 64400, gradePay: "6600", cadre: "Class 1 (Group A)" },
    23: { basePay: 67700, gradePay: "6600", cadre: "Class 1 (Group A)" },
    24: { basePay: 78800, gradePay: "7600", cadre: "Class 1 (Group A)" },
    25: { basePay: 118500, gradePay: "8700", cadre: "Class 1 (Group A)" },
    26: { basePay: 123100, gradePay: "8700", cadre: "Class 1 (Group A)" },
    27: { basePay: 131100, gradePay: "8900", cadre: "Class 1 (Group A)" },
    28: { basePay: 135100, gradePay: "8900", cadre: "Class 1 (Group A)" },
    29: { basePay: 144200, gradePay: "10000", cadre: "Class 1 (Group A)" },
    30: { basePay: 182200, gradePay: "12000", cadre: "Apex Scale" },
    31: { basePay: 225000, gradePay: "Cabinet Sec", cadre: "Apex Scale" },
};

const calculateIncrements = (basePay: number) => {
    const increments = [basePay];
    let currentPay = basePay;

    for (let i = 1; i <= 40; i++) {
        // Standard 7th CPC: Next Pay = round((currentPay × 1.03) / 100) × 100
        const nextPay = Math.round((currentPay * 1.03) / 100) * 100;
        increments.push(nextPay);
        currentPay = nextPay;
    }

    return increments;
};

const MAX_SELECTED_LEVELS = 3;

const COLUMN_THEMES = [
    { header: "bg-blue-600 text-white", cell: "text-blue-900 bg-blue-50/30" },
    { header: "bg-emerald-600 text-white", cell: "text-emerald-900 bg-emerald-50/30" },
    { header: "bg-violet-600 text-white", cell: "text-violet-900 bg-violet-50/30" },
    { header: "bg-amber-600 text-white", cell: "text-amber-900 bg-amber-50/30" },
];

// Precompute increments once at module load for all 31 pay levels (S-1 to S-31)
const ALL_LEVEL_NUMBERS = Object.keys(payMatrix).map(Number);

const ALL_PAY_MATRICES = ALL_LEVEL_NUMBERS.map((lvl) => {
    const data = payMatrix[lvl];
    return {
        lvl,
        data,
        increments: calculateIncrements(data.basePay),
    };
});

const PAY_MATRIX_BY_LEVEL = Object.fromEntries(
    ALL_PAY_MATRICES.map((entry) => [entry.lvl, entry])
) as Record<number, (typeof ALL_PAY_MATRICES)[number]>;

export default function PayScalePage() {
    const [activeTab, setActiveTab] = useState<'matrix' | 'finder'>('matrix');
    const [selectedLevels, setSelectedLevels] = useState<number[]>([13, 14, 15]);
    const [currentPayInput, setCurrentPayInput] = useState('');

    const toggleLevel = (lvl: number) => {
        setSelectedLevels(prev => {
            if (prev.includes(lvl)) {
                if (prev.length === 1) return prev; // Keep at least 1 selected
                return prev.filter(item => item !== lvl);
            }
            if (prev.length >= MAX_SELECTED_LEVELS) {
                // Auto-unselect the 1st selected level when selecting a 4th
                return [...prev.slice(1), lvl];
            }
            return [...prev, lvl];
        });
    };

    const sortedSelectedLevels = useMemo(() => {
        return [...selectedLevels].sort((a, b) => a - b);
    }, [selectedLevels]);

    const levelMatrixColumns = useMemo(() => {
        return sortedSelectedLevels.map(lvl => PAY_MATRIX_BY_LEVEL[lvl] || PAY_MATRIX_BY_LEVEL[15]);
    }, [sortedSelectedLevels]);

    const parsedCurrentPay = parseFloat(currentPayInput);
    const hasSearchPay = !isNaN(parsedCurrentPay) && parsedCurrentPay > 0;

    // Find all pay levels (S-1 to S-31) where the entered basic pay appears
    const matchedPayLevels = useMemo(() => {
        if (!hasSearchPay) return [];
        return ALL_PAY_MATRICES
            .map(item => {
                const stageIndex = item.increments.findIndex(pay => pay === parsedCurrentPay);
                return {
                    lvl: item.lvl,
                    stageIndex,
                    data: item.data,
                    nextPay: stageIndex >= 0 && stageIndex < item.increments.length - 1
                        ? item.increments[stageIndex + 1]
                        : null,
                };
            })
            .filter(m => m.stageIndex >= 0);
    }, [hasSearchPay, parsedCurrentPay]);

    const focusMatchedLevelsInTable = (levelsToFocus: number[]) => {
        if (levelsToFocus.length === 0) return;
        setSelectedLevels(levelsToFocus.slice(0, MAX_SELECTED_LEVELS));
        setActiveTab('matrix');
    };

    return (
        <div className="min-h-screen bg-slate-50/50 py-4 sm:py-6 px-3 sm:px-6 lg:px-8 font-sans">
            <div className="max-w-7xl mx-auto space-y-5 animate-in slide-in-from-bottom-4 duration-500">

                {/* Compact Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 rounded-xl shadow-sm border border-slate-200/80">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                            <TrendingUp size={18} />
                        </div>
                        <h1 className="text-lg sm:text-xl font-extrabold text-slate-800 tracking-tight">
                            7th Pay Commission Scale Viewer
                        </h1>
                    </div>

                    <Button
                        type="button"
                        onClick={() => window.print()}
                        variant="outline"
                        size="sm"
                        className="flex items-center gap-1.5 border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold rounded-lg text-xs sm:text-sm h-9 px-3 cursor-pointer"
                    >
                        <Printer size={14} />
                        Print Scale Matrix
                    </Button>
                </div>

                {/* Attractive Feature Tabs */}
                <div className="bg-white p-1.5 rounded-2xl shadow-sm border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <button
                        type="button"
                        onClick={() => setActiveTab('matrix')}
                        className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer ${
                            activeTab === 'matrix'
                                ? 'bg-slate-900 text-white shadow-sm'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                    >
                        <Table2 size={16} />
                        <span>Pay Scale Matrix &amp; Comparison</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('finder')}
                        className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer ${
                            activeTab === 'finder'
                                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                                : 'text-slate-600 hover:bg-blue-50/70 hover:text-blue-700'
                        }`}
                    >
                        <Sparkles size={16} />
                        <span>Enter Basic &amp; Find Pay Levels</span>
                        {hasSearchPay && matchedPayLevels.length > 0 && (
                            <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                                activeTab === 'finder'
                                    ? 'bg-white/20 text-white'
                                    : 'bg-emerald-100 text-emerald-800'
                            }`}>
                                {matchedPayLevels.length} Found
                            </span>
                        )}
                    </button>
                </div>

                {activeTab === 'finder' ? (
                    <div className="space-y-5 animate-in fade-in duration-300">
                        {/* Hero Search Card */}
                        <Card className="border-0 shadow-md rounded-2xl overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white">
                            <CardContent className="p-5 sm:p-8 space-y-5">
                                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                                    <div className="space-y-2 max-w-2xl">
                                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-200 bg-white/10 border border-white/15 px-3 py-1 rounded-full">
                                            <Sparkles size={12} className="text-amber-300" />
                                            Smart Pay Level &amp; Stage Finder
                                        </div>
                                        <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                                            Enter Basic &amp; Find Pay Levels
                                        </h2>
                                        <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed">
                                            मूळ वेतनावरून स्तर व टप्पा शोधा — Enter your Basic Pay to instantly discover every matching 7th Pay Commission Pay Level (S-1 to S-31), Stage, Grade Pay, and next increment.
                                        </p>
                                    </div>

                                    <div className="w-full lg:w-80 shrink-0">
                                        <div className="relative">
                                            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
                                                <IndianRupee size={15} />
                                            </div>
                                            <Input
                                                type="number"
                                                placeholder="Enter Basic e.g. 32000"
                                                value={currentPayInput}
                                                onChange={(e) => setCurrentPayInput(e.target.value)}
                                                className="pl-12 pr-10 bg-white text-slate-900 placeholder:text-slate-400 border-0 focus-visible:ring-2 focus-visible:ring-amber-400 font-black text-base sm:text-lg h-12 rounded-xl shadow-lg"
                                            />
                                            {currentPayInput && (
                                                <button
                                                    type="button"
                                                    onClick={() => setCurrentPayInput('')}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                                                    aria-label="Clear basic pay"
                                                >
                                                    <X size={18} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/10">
                                    <span className="text-xs font-semibold text-blue-200">Quick Examples:</span>
                                    {[
                                        { pay: 32000, hint: 'S-6 & S-12' },
                                        { pay: 35400, hint: 'S-13' },
                                        { pay: 41800, hint: 'Multiple' },
                                        { pay: 56100, hint: 'S-20' },
                                        { pay: 78800, hint: 'S-24' },
                                    ].map((sample) => (
                                        <button
                                            key={sample.pay}
                                            type="button"
                                            onClick={() => setCurrentPayInput(String(sample.pay))}
                                            className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full transition-all cursor-pointer border ${
                                                parsedCurrentPay === sample.pay
                                                    ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm'
                                                    : 'bg-white/10 hover:bg-white/20 text-white border-white/15'
                                            }`}
                                        >
                                            <span>₹{sample.pay.toLocaleString('en-IN')}</span>
                                            <span className="text-[10px] opacity-75">({sample.hint})</span>
                                        </button>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Results Area */}
                        {!hasSearchPay ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <button
                                    type="button"
                                    onClick={() => setCurrentPayInput('32000')}
                                    className="text-left p-5 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group"
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
                                            Multi-Level Example
                                        </span>
                                        <ArrowRight size={16} className="text-slate-400 group-hover:text-blue-600 transition-colors" />
                                    </div>
                                    <div className="text-lg font-black text-slate-900">Basic Pay ₹32,000</div>
                                    <p className="text-xs text-slate-600 mt-1">
                                        Found in <span className="font-bold text-emerald-700">2 Pay Levels</span>: <span className="font-bold">S-6</span> (Stage 17) &amp; <span className="font-bold">S-12</span> (Stage 1).
                                    </p>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setCurrentPayInput('35400')}
                                    className="text-left p-5 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group"
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                                            Single-Level Example
                                        </span>
                                        <ArrowRight size={16} className="text-slate-400 group-hover:text-blue-600 transition-colors" />
                                    </div>
                                    <div className="text-lg font-black text-slate-900">Basic Pay ₹35,400</div>
                                    <p className="text-xs text-slate-600 mt-1">
                                        Found in <span className="font-bold text-emerald-700">1 Pay Level</span>: <span className="font-bold">S-13</span> (Stage 1).
                                    </p>
                                </button>
                            </div>
                        ) : matchedPayLevels.length > 0 ? (
                            <div className="space-y-4">
                                {/* Summary Banner */}
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3.5 shadow-2xs">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                            <CheckCircle2 size={20} />
                                        </div>
                                        <div>
                                            <div className="text-sm sm:text-base font-extrabold text-emerald-950">
                                                Basic ₹{parsedCurrentPay.toLocaleString('en-IN')} found in {matchedPayLevels.length} Pay {matchedPayLevels.length === 1 ? 'Level' : 'Levels'}
                                            </div>
                                            <div className="text-xs font-semibold text-emerald-800">
                                                Matching Levels: {matchedPayLevels.map(m => `S-${m.lvl} (Stage ${m.stageIndex + 1})`).join('  •  ')}
                                            </div>
                                        </div>
                                    </div>

                                    <Button
                                        type="button"
                                        onClick={() => focusMatchedLevelsInTable(matchedPayLevels.map(m => m.lvl))}
                                        className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm h-9 px-4 rounded-xl cursor-pointer flex items-center gap-1.5 shrink-0"
                                    >
                                        Compare in Matrix
                                        <ArrowRight size={14} />
                                    </Button>
                                </div>

                                {/* Detailed Level Cards */}
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {matchedPayLevels.map((m, idx) => {
                                        const theme = COLUMN_THEMES[idx % COLUMN_THEMES.length];
                                        return (
                                            <Card key={m.lvl} className="border-slate-200 shadow-sm hover:shadow-md transition-shadow rounded-2xl overflow-hidden bg-white">
                                                <div className={`px-4 py-3 flex items-center justify-between ${theme.header}`}>
                                                    <div>
                                                        <div className="text-lg font-black leading-tight">Pay Level S-{m.lvl}</div>
                                                        <div className="text-[11px] font-semibold opacity-90">{m.data.cadre}</div>
                                                    </div>
                                                    <span className="bg-white/20 backdrop-blur-xs text-white text-xs font-black px-3 py-1 rounded-full">
                                                        Stage {m.stageIndex + 1} / 41
                                                    </span>
                                                </div>

                                                <CardContent className="p-4 space-y-3">
                                                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                                                        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5">
                                                            <div className="text-[10px] font-bold uppercase text-slate-500">Your Basic</div>
                                                            <div className="text-sm font-black text-slate-900 tabular-nums mt-0.5">
                                                                ₹{parsedCurrentPay.toLocaleString('en-IN')}
                                                            </div>
                                                        </div>
                                                        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5">
                                                            <div className="text-[10px] font-bold uppercase text-slate-500">Grade Pay</div>
                                                            <div className="text-sm font-black text-slate-900 mt-0.5">
                                                                GP {m.data.gradePay}
                                                            </div>
                                                        </div>
                                                        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5">
                                                            <div className="text-[10px] font-bold uppercase text-slate-500">Entry Pay (Stage 1)</div>
                                                            <div className="text-sm font-bold text-slate-700 tabular-nums mt-0.5">
                                                                ₹{m.data.basePay.toLocaleString('en-IN')}
                                                            </div>
                                                        </div>
                                                        <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-2.5">
                                                            <div className="text-[10px] font-bold uppercase text-emerald-700">Next Increment (+3%)</div>
                                                            <div className="text-sm font-black text-emerald-800 tabular-nums mt-0.5">
                                                                {m.nextPay ? `₹${m.nextPay.toLocaleString('en-IN')}` : 'Max Stage'}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        onClick={() => focusMatchedLevelsInTable([m.lvl])}
                                                        className="w-full h-9 rounded-xl border-slate-200 hover:bg-slate-900 hover:text-white font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
                                                    >
                                                        View S-{m.lvl} Full Progression Table
                                                        <ArrowRight size={13} />
                                                    </Button>
                                                </CardContent>
                                            </Card>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : (
                            <Card className="border-amber-200 bg-amber-50/70 rounded-2xl">
                                <CardContent className="p-5 text-center space-y-1.5">
                                    <div className="text-sm font-extrabold text-amber-950">
                                        No exact match found for ₹{parsedCurrentPay.toLocaleString('en-IN')}
                                    </div>
                                    <p className="text-xs text-amber-800">
                                        This value does not appear as an exact stage cell in Maharashtra 7th Pay Commission Levels S-1 to S-31. Try a standard matrix value like ₹32,000, ₹35,400, or ₹41,800.
                                    </p>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                ) : (
                <div className="grid grid-cols-1 xl:grid-cols-4 gap-5">

                    {/* Left Panel: Multi-Select Level Explorer (Max 3) */}
                    <div className="xl:col-span-1 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <h2 className="text-sm sm:text-base font-bold text-slate-800">
                                Select Pay Levels (Max 3)
                            </h2>
                            <span className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                                {selectedLevels.length}/3 Selected
                            </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-2 max-h-[300px] xl:max-h-[540px] overflow-y-auto pr-1 pb-2">
                            {ALL_LEVEL_NUMBERS.map((lvl) => {
                                const data = payMatrix[lvl];
                                const isActive = selectedLevels.includes(lvl);
                                return (
                                    <button
                                        key={lvl}
                                        type="button"
                                        onClick={() => toggleLevel(lvl)}
                                        className={`rounded-xl border transition-all duration-150 p-2.5 text-left flex flex-col justify-between h-18 cursor-pointer
                                            ${isActive
                                                ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                                                : 'bg-white border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 text-slate-700'
                                            }
                                        `}
                                    >
                                        <div className="flex justify-between items-center w-full gap-1">
                                            <span className={`text-sm font-black ${isActive ? 'text-white' : 'text-slate-900'}`}>
                                                S-{lvl}
                                            </span>
                                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded truncate ${isActive ? 'bg-blue-700 text-blue-100' : 'bg-slate-100 text-slate-600'}`}>
                                                GP {data.gradePay}
                                            </span>
                                        </div>
                                        <div className={`text-xs font-semibold tabular-nums ${isActive ? 'text-blue-100' : 'text-emerald-700'}`}>
                                            ₹ {data.basePay.toLocaleString('en-IN')}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Right Panel: Side-by-Side Comparison Matrix */}
                    <div className="xl:col-span-3 space-y-4">

                        {/* Compact Quick Lookup Banner */}
                        <div className="p-3.5 bg-white border border-slate-200/80 rounded-xl shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <Layers size={16} className="text-blue-600 shrink-0" />
                                <span className="text-xs sm:text-sm font-bold text-slate-800">
                                    Quick Highlight in Table
                                </span>
                                {hasSearchPay && matchedPayLevels.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('finder')}
                                        className="text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2 py-0.5 rounded-full cursor-pointer"
                                    >
                                        Found in {matchedPayLevels.map(m => `S-${m.lvl}`).join(', ')} →
                                    </button>
                                )}
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Input
                                    type="number"
                                    placeholder="Enter Basic e.g. 32000"
                                    value={currentPayInput}
                                    onChange={(e) => setCurrentPayInput(e.target.value)}
                                    className="w-full sm:w-48 bg-slate-50 border-slate-200 font-semibold text-xs sm:text-sm h-9"
                                />
                                {matchedPayLevels
                                    .filter(m => selectedLevels.includes(m.lvl))
                                    .map(m => (
                                        <span key={m.lvl} className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg whitespace-nowrap">
                                            S-{m.lvl}: Stage {m.stageIndex + 1}
                                        </span>
                                    ))}
                            </div>
                        </div>

                        {/* Side-by-Side Comparison Table */}
                        <Card className="border-slate-300 shadow-sm rounded-2xl overflow-hidden flex flex-col bg-white p-0">
                            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
                                <table className="w-full text-xs sm:text-sm text-center border-collapse [&_th]:border [&_th]:border-slate-300 [&_td]:border [&_td]:border-slate-300">
                                    <thead className="sticky top-0 z-20 bg-slate-100">
                                        <tr>
                                            <th className="px-2.5 py-2.5 font-extrabold text-slate-800 bg-slate-200 sticky left-0 z-30 w-14">
                                                Stage
                                            </th>
                                            {levelMatrixColumns.map((col, idx) => {
                                                const theme = COLUMN_THEMES[idx % COLUMN_THEMES.length];
                                                return (
                                                    <th key={col.lvl} className={`px-2.5 py-2 font-bold ${theme.header} min-w-[92px]`}>
                                                        <div className="text-sm sm:text-base font-black leading-tight">S-{col.lvl}</div>
                                                        <div className="text-[10px] font-semibold opacity-90 whitespace-nowrap">
                                                            GP {col.data.gradePay}
                                                        </div>
                                                    </th>
                                                );
                                            })}
                                        </tr>
                                    </thead>
                                    <tbody className="text-slate-800">
                                        {Array.from({ length: 41 }).map((_, stageIdx) => (
                                            <tr key={stageIdx} className={stageIdx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}>
                                                <td className="px-2.5 py-2 font-bold text-slate-900 bg-slate-100 sticky left-0 z-10 tabular-nums">
                                                    {stageIdx + 1}
                                                </td>
                                                {levelMatrixColumns.map((col, colIdx) => {
                                                    const pay = col.increments[stageIdx];
                                                    const isHighlighted = hasSearchPay && pay === parsedCurrentPay;
                                                    const theme = COLUMN_THEMES[colIdx % COLUMN_THEMES.length];
                                                    return (
                                                        <td
                                                            key={`${col.lvl}-${stageIdx}`}
                                                            className={`px-2.5 py-2 font-bold tabular-nums whitespace-nowrap ${
                                                                isHighlighted
                                                                    ? 'bg-amber-200 text-amber-950 ring-1 ring-inset ring-amber-500'
                                                                    : theme.cell
                                                            }`}
                                                        >
                                                            ₹{pay.toLocaleString('en-IN')}
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </Card>
                    </div>

                </div>
                )}
            </div>
        </div>
    );
}
