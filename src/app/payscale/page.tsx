"use client";

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { TrendingUp, Search, Printer, CheckCircle2, X } from "lucide-react";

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

const COLUMN_THEMES = [
    { header: "bg-blue-600 text-white", cell: "text-blue-900 bg-blue-50/30", badge: "bg-blue-100 text-blue-800 border-blue-200" },
    { header: "bg-emerald-600 text-white", cell: "text-emerald-900 bg-emerald-50/30", badge: "bg-emerald-100 text-emerald-800 border-emerald-200" },
    { header: "bg-violet-600 text-white", cell: "text-violet-900 bg-violet-50/30", badge: "bg-violet-100 text-violet-800 border-violet-200" },
    { header: "bg-amber-600 text-white", cell: "text-amber-900 bg-amber-50/30", badge: "bg-amber-100 text-amber-800 border-amber-200" },
];

export default function PayScalePage() {
    const [selectedLevels, setSelectedLevels] = useState<number[]>([13, 14, 15]);
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPayInput, setCurrentPayInput] = useState('');
    const [limitWarning, setLimitWarning] = useState(false);

    const toggleLevel = (lvl: number) => {
        setSelectedLevels(prev => {
            if (prev.includes(lvl)) {
                if (prev.length === 1) return prev; // Keep at least 1 selected
                setLimitWarning(false);
                return prev.filter(item => item !== lvl);
            }
            if (prev.length >= 4) {
                setLimitWarning(true);
                return prev;
            }
            setLimitWarning(false);
            return [...prev, lvl].sort((a, b) => a - b);
        });
    };

    const removeLevel = (lvl: number) => {
        setSelectedLevels(prev => {
            if (prev.length <= 1) return prev;
            setLimitWarning(false);
            return prev.filter(item => item !== lvl);
        });
    };

    const levelMatrixColumns = useMemo(() => {
        return selectedLevels.map(lvl => {
            const data = payMatrix[lvl] || payMatrix[15];
            return {
                lvl,
                data,
                increments: calculateIncrements(data.basePay)
            };
        });
    }, [selectedLevels]);

    const filteredLevels = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) return Object.keys(payMatrix).map(Number);

        return Object.entries(payMatrix).filter(([lvl, data]) => {
            const lvlMatch = `s-${lvl}`.includes(query) || lvl.includes(query);
            const gpMatch = data.gradePay.toLowerCase().includes(query);
            const baseMatch = data.basePay.toString().includes(query);
            const cadreMatch = data.cadre.toLowerCase().includes(query);
            return lvlMatch || gpMatch || baseMatch || cadreMatch;
        }).map(([lvl]) => Number(lvl));
    }, [searchQuery]);

    const parsedCurrentPay = parseFloat(currentPayInput);
    const hasSearchPay = !isNaN(parsedCurrentPay) && parsedCurrentPay > 0;

    const matchedStages = useMemo(() => {
        if (!hasSearchPay) return [];
        return levelMatrixColumns
            .map(col => ({
                lvl: col.lvl,
                stageIndex: col.increments.findIndex(pay => pay === parsedCurrentPay)
            }))
            .filter(m => m.stageIndex >= 0);
    }, [hasSearchPay, parsedCurrentPay, levelMatrixColumns]);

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

                <div className="grid grid-cols-1 xl:grid-cols-4 gap-5">

                    {/* Left Panel: Multi-Select Level Explorer (Max 4) */}
                    <div className="xl:col-span-1 space-y-3">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <h2 className="text-sm sm:text-base font-bold text-slate-800">
                                    Select Pay Levels (Max 4)
                                </h2>
                                <span className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                                    {selectedLevels.length}/4 Selected
                                </span>
                            </div>

                            {limitWarning && (
                                <div className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                                    Maximum 4 scales can be compared side-by-side. Tap a selected scale to remove it.
                                </div>
                            )}

                            {/* Active Selected Chips */}
                            <div className="flex flex-wrap items-center gap-1.5">
                                {selectedLevels.map((lvl, idx) => {
                                    const theme = COLUMN_THEMES[idx % COLUMN_THEMES.length];
                                    return (
                                        <span
                                            key={lvl}
                                            className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full border ${theme.badge}`}
                                        >
                                            S-{lvl}
                                            {selectedLevels.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeLevel(lvl)}
                                                    className="hover:opacity-75 cursor-pointer"
                                                    aria-label={`Remove S-${lvl}`}
                                                >
                                                    <X size={12} />
                                                </button>
                                            )}
                                        </span>
                                    );
                                })}
                            </div>

                            {/* Search Box */}
                            <div className="relative">
                                <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
                                <Input
                                    placeholder="Search S-15, GP 4200 or 56100"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="pl-9 bg-white border-slate-200 text-xs h-9 rounded-lg"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-2 max-h-[300px] xl:max-h-[540px] overflow-y-auto pr-1 pb-2">
                            {filteredLevels.map((lvl) => {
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

                        {/* Interactive Stage Finder */}
                        <div className="p-3.5 bg-white border border-slate-200/80 rounded-xl shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                            <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-1.5">
                                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                                Find Your Pay Stage (वेतन टप्पा शोधा)
                            </h3>
                            <div className="flex flex-wrap items-center gap-2">
                                <Input
                                    type="number"
                                    placeholder="Enter Basic Pay e.g. 41800"
                                    value={currentPayInput}
                                    onChange={(e) => setCurrentPayInput(e.target.value)}
                                    className="w-full sm:w-48 bg-slate-50 border-slate-200 font-semibold text-xs sm:text-sm h-9"
                                />
                                {matchedStages.map(m => (
                                    <span key={m.lvl} className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg whitespace-nowrap">
                                        S-{m.lvl}: Stage {m.stageIndex + 1}
                                    </span>
                                ))}
                            </div>
                        </div>

                        {/* Side-by-Side Comparison Table */}
                        <Card className="border-slate-300 shadow-sm rounded-2xl overflow-hidden flex flex-col bg-white">
                            <CardHeader className="bg-slate-900 text-white px-4 py-3 flex flex-row items-center justify-between">
                                <CardTitle className="text-sm sm:text-base font-bold text-white">
                                    Side-by-Side Pay Scale Comparison ({selectedLevels.map(l => `S-${l}`).join(' vs ')})
                                </CardTitle>
                            </CardHeader>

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
