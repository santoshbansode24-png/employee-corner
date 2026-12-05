"use client";

import React, { useState, useMemo } from 'react';
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { TrendingUp, Printer, Search, CheckCircle2 } from "lucide-react";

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
            .map(item => ({
                lvl: item.lvl,
                stageIndex: item.increments.findIndex(pay => pay === parsedCurrentPay),
            }))
            .filter(m => m.stageIndex >= 0);
    }, [hasSearchPay, parsedCurrentPay]);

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

                {/* Light Glowing Enter Basic & Find Pay Levels Bar */}
                <div className="bg-gradient-to-r from-sky-50 via-indigo-50/90 to-emerald-50/80 px-3.5 py-3 sm:px-5 rounded-2xl border border-blue-200/90 border-b-4 border-b-blue-300/90 shadow-[0_8px_24px_-6px_rgba(59,130,246,0.22)] flex flex-col sm:flex-row sm:items-center justify-start gap-2.5 sm:gap-3">
                    <div className="inline-flex items-center justify-center sm:justify-start gap-2 bg-gradient-to-b from-blue-500 to-indigo-600 text-white px-3.5 py-2 rounded-xl border-b-2 border-b-indigo-800 shadow-[0_4px_14px_-2px_rgba(59,130,246,0.45)] text-xs sm:text-sm font-extrabold tracking-tight whitespace-nowrap">
                        <Search size={15} className="shrink-0 text-blue-100" />
                        <span>Enter Basic &amp; Find Pay Levels</span>
                    </div>

                    <div className="relative w-full sm:w-44 shrink-0">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-extrabold text-blue-600">₹</span>
                        <Input
                            type="number"
                            placeholder="e.g. 32000"
                            value={currentPayInput}
                            onChange={(e) => setCurrentPayInput(e.target.value)}
                            className="pl-7 bg-white border border-blue-200 ring-2 ring-blue-100/80 focus-visible:ring-emerald-400 focus-visible:border-emerald-400 font-extrabold text-slate-900 placeholder:text-slate-400 text-sm h-10 rounded-xl shadow-sm tabular-nums"
                        />
                    </div>

                    {hasSearchPay && (
                        matchedPayLevels.length > 0 ? (
                            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-300 shadow-[0_4px_14px_-3px_rgba(16,185,129,0.28)] px-3.5 py-2 rounded-xl">
                                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                                <p className="text-xs sm:text-sm font-extrabold text-emerald-700 tracking-wide">
                                    {matchedPayLevels.map(m => `S-${m.lvl} (Stage ${m.stageIndex + 1})`).join(', ')}
                                </p>
                            </div>
                        ) : (
                            <p className="text-xs sm:text-sm font-bold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
                                No matching pay level found
                            </p>
                        )
                    )}
                </div>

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
            </div>
        </div>
    );
}
