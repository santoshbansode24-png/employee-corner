"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TableProperties, LayoutGrid, ChevronUp, ChevronDown } from 'lucide-react';

interface ArrearsPreviewSectionProps {
    results: any[];
    summary: any;
    category: string;
    customColumns: any[];
    isTableExpanded: boolean;
    setIsTableExpanded: React.Dispatch<React.SetStateAction<boolean>>;
    fromMonth?: string;
    toMonth?: string;
    toggles?: {
        includeTA?: boolean;
        includeHRA?: boolean;
        includeDA?: boolean;
        drawnIs6thPay?: boolean;
    };
}

const formatINR = (val: number) => {
    if (val === undefined || val === null || isNaN(val)) return '0';
    return val.toLocaleString('en-IN');
};

const formatDateDMY = (dateStr?: string) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
        return `${parts[2].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[0]}`;
    }
    if (parts.length === 2) {
        return `${parts[1].padStart(2, '0')}/${parts[0]}`;
    }
    return dateStr;
};

const ArrearsPreviewSection: React.FC<ArrearsPreviewSectionProps> = ({
    results,
    summary,
    category,
    customColumns,
    isTableExpanded,
    setIsTableExpanded,
    fromMonth,
    toMonth,
    toggles
}) => {
    const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
    const [showAllRows, setShowAllRows] = useState(false);

    if (!results || results.length === 0) return null;

    const visibleResults = (showAllRows || results.length <= 60) ? results : results.slice(0, 50);

    const isDue6thCPC = results.some(r => r.due?.is6thPay);
    const isDrawn6thCPC = results.some(r => r.drawn?.is6thPay) || Boolean(toggles?.drawnIs6thPay);
    const includeTA = toggles?.includeTA !== false;
    const includeHRA = toggles?.includeHRA !== false;
    const includeDA = toggles?.includeDA !== false;

    const baseAllowanceCount = 1 + (includeDA ? 1 : 0) + (includeHRA ? 1 : 0) + (includeTA ? 1 : 0);
    const dueColSpan = baseAllowanceCount + (isDue6thCPC ? 2 : 0) + customColumns.length + 1;
    const drawnColSpan = baseAllowanceCount + (isDrawn6thCPC ? 2 : 0) + customColumns.length + 1;
    const diffColSpan = baseAllowanceCount + (isDue6thCPC ? 1 : 0) + customColumns.length + (category === 'NPS' ? 3 : 2);

    const fromFormatted = formatDateDMY(fromMonth);
    const toFormatted = formatDateDMY(toMonth);
    const dateRangeLabel = fromFormatted && toFormatted 
        ? `${fromFormatted} to ${toFormatted}` 
        : `${summary.monthCount} months period`;

    return (
        <div className="space-y-6 pt-4 animate-in fade-in duration-500">
            {/* Summary Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                <Card className="bg-white border-blue-200 shadow-sm rounded-xl">
                    <CardContent className="p-4 sm:p-5">
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Due (देय)</p>
                        <p className="text-xl sm:text-2xl font-black text-slate-800 mt-1 tabular-nums">₹{formatINR(summary.totalDue)}</p>
                        <p className="text-[11px] text-blue-600 font-medium mt-1 truncate" title={dateRangeLabel}>
                            {dateRangeLabel} ({summary.monthCount}M{results.length > summary.monthCount ? `, ${results.length} periods` : ''})
                        </p>
                    </CardContent>
                </Card>

                <Card className="bg-white border-orange-200 shadow-sm rounded-xl">
                    <CardContent className="p-4 sm:p-5">
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Drawn (आहरित)</p>
                        <p className="text-xl sm:text-2xl font-black text-slate-800 mt-1 tabular-nums">₹{formatINR(summary.totalDrawn)}</p>
                        <p className="text-[11px] text-orange-600 font-medium mt-1">Already received</p>
                    </CardContent>
                </Card>

                <Card className="bg-white border-indigo-200 shadow-sm rounded-xl">
                    <CardContent className="p-4 sm:p-5">
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                            {category === 'NPS' ? 'Total Amount (+14%)' : 'Gross Diff (फरक)'}
                        </p>
                        <p className="text-xl sm:text-2xl font-black text-indigo-700 mt-1 tabular-nums">
                            ₹{formatINR(category === 'NPS' ? summary.totalTotalAmount : summary.totalDiff)}
                        </p>
                        <p className="text-[11px] text-indigo-500 font-medium mt-1 tabular-nums">
                            Gross: ₹{formatINR(summary.totalGrossAmount || summary.totalDiff)}
                        </p>
                    </CardContent>
                </Card>

                {category === 'NPS' ? (
                    <Card className="bg-white border-amber-200 shadow-sm rounded-xl">
                        <CardContent className="p-4 sm:p-5">
                            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">DCPS 10% (कपात)</p>
                            <p className="text-xl sm:text-2xl font-black text-amber-700 mt-1 tabular-nums">₹{formatINR(summary.totalDCPS)}</p>
                            <p className="text-[11px] text-amber-600 font-medium mt-1 tabular-nums">Govt 14%: ₹{formatINR(summary.totalNPS14)}</p>
                        </CardContent>
                    </Card>
                ) : (
                    <Card className="bg-white border-slate-200 shadow-sm rounded-xl">
                        <CardContent className="p-4 sm:p-5">
                            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">GPF Scheme</p>
                            <p className="text-xl sm:text-2xl font-black text-slate-700 mt-1 tabular-nums">₹0</p>
                            <p className="text-[11px] text-slate-500 font-medium mt-1">No DCPS deducted</p>
                        </CardContent>
                    </Card>
                )}

                <Card className="col-span-2 sm:col-span-2 lg:col-span-1 bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-600/20 rounded-xl">
                    <CardContent className="p-4 sm:p-5">
                        <p className="text-xs font-bold text-emerald-100 uppercase tracking-wider">Net Payable (निव्वळ)</p>
                        <p className="text-2xl sm:text-3xl font-black text-white mt-1 tabular-nums">₹{formatINR(summary.netPayable)}</p>
                        <p className="text-[11px] text-emerald-200 font-medium mt-1">Final Disbursable</p>
                    </CardContent>
                </Card>
            </div>

            {/* Statement Preview Card */}
            <Card className="bg-white border-slate-300 shadow-sm rounded-2xl overflow-hidden">
                <CardHeader className="bg-slate-50 border-b border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <TableProperties size={20} className="text-blue-600 shrink-0" />
                        <CardTitle className="text-base sm:text-lg font-bold text-slate-800">
                            Statement Grid ({results.length} Months)
                        </CardTitle>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-2">
                        <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 shadow-2xs">
                            <button
                                type="button"
                                onClick={() => setViewMode('table')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                                    viewMode === 'table'
                                        ? 'bg-blue-600 text-white shadow-xs'
                                        : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                <TableProperties size={14} />
                                Table Grid
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('grid')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                                    viewMode === 'grid'
                                        ? 'bg-blue-600 text-white shadow-xs'
                                        : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                <LayoutGrid size={14} />
                                Card Grid
                            </button>
                        </div>

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setIsTableExpanded(!isTableExpanded)}
                            className="text-slate-700 border-slate-300 hover:bg-slate-100 cursor-pointer h-8 px-2.5"
                        >
                            {isTableExpanded ? (
                                <span className="flex items-center gap-1 text-xs font-semibold">Collapse <ChevronUp size={15} /></span>
                            ) : (
                                <span className="flex items-center gap-1 text-xs font-semibold">Expand <ChevronDown size={15} /></span>
                            )}
                        </Button>
                    </div>
                </CardHeader>

                {isTableExpanded && viewMode === 'table' && (
                    <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
                        <table className="w-full text-xs sm:text-sm text-left border-collapse [&_th]:border [&_th]:border-slate-400 [&_td]:border [&_td]:border-slate-300">
                            <thead className="sticky top-0 z-20 bg-slate-100 text-slate-800 font-bold uppercase tracking-wider">
                                <tr>
                                    <th className="p-2.5 text-center bg-slate-100">SR</th>
                                    <th className="p-2.5 text-center sticky left-0 z-30 bg-slate-100 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.12)]">Month</th>
                                    <th colSpan={dueColSpan} className="p-2 text-center bg-emerald-50 text-emerald-800">
                                        Due Amount (देय रक्कम)
                                    </th>
                                    <th colSpan={drawnColSpan} className="p-2 text-center bg-orange-50 text-orange-800">
                                        Drawn Amount {!isDue6thCPC && isDrawn6thCPC ? '(6th Pay)' : ''} (आहरित रक्कम)
                                    </th>
                                    <th colSpan={diffColSpan} className="p-2 text-center bg-slate-200 text-slate-800 font-extrabold uppercase tracking-wider">
                                        DIFFERENCE (फरक)
                                    </th>
                                    {category === 'NPS' && (
                                        <th className="p-2.5 text-center bg-white text-slate-800 font-bold whitespace-nowrap">NPS 10%</th>
                                    )}
                                    <th className="p-2.5 text-center bg-[#dcfce7] text-emerald-950 font-black whitespace-nowrap">NET PAYABLE</th>
                                </tr>
                                <tr className="bg-slate-50 text-[10px] text-slate-700">
                                    <th className="p-1.5 bg-slate-50"></th>
                                    <th className="p-1.5 sticky left-0 z-30 bg-slate-50 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.12)]"></th>
                                    {/* Due Subheads */}
                                    <th className="p-1.5 text-center whitespace-nowrap">Pay</th>
                                    {isDue6thCPC && (
                                        <>
                                            <th className="p-1.5 text-center whitespace-nowrap">G.P.</th>
                                            <th className="p-1.5 text-center font-bold bg-emerald-50/50 whitespace-nowrap">Total Basic</th>
                                        </>
                                    )}
                                    {includeDA && <th className="p-1.5 text-center whitespace-nowrap">DA</th>}
                                    {includeHRA && <th className="p-1.5 text-center whitespace-nowrap">HRA</th>}
                                    {includeTA && <th className="p-1.5 text-center whitespace-nowrap">TA</th>}
                                    {customColumns.map(c => <th key={`due-th-${c.id}`} className="p-1.5 text-center whitespace-nowrap">{c.label}</th>)}
                                    <th className="p-1.5 text-center font-bold bg-emerald-50/80 whitespace-nowrap">Total</th>
                                    {/* Drawn Subheads */}
                                    <th className="p-1.5 text-center whitespace-nowrap">Pay</th>
                                    {isDrawn6thCPC && (
                                        <>
                                            <th className="p-1.5 text-center whitespace-nowrap">G.P.</th>
                                            <th className="p-1.5 text-center font-bold bg-orange-50/50 whitespace-nowrap">Total Basic</th>
                                        </>
                                    )}
                                    {includeDA && <th className="p-1.5 text-center whitespace-nowrap">DA</th>}
                                    {includeHRA && <th className="p-1.5 text-center whitespace-nowrap">HRA</th>}
                                    {includeTA && <th className="p-1.5 text-center whitespace-nowrap">TA</th>}
                                    {customColumns.map(c => <th key={`drawn-th-${c.id}`} className="p-1.5 text-center whitespace-nowrap">{c.label}</th>)}
                                    <th className="p-1.5 text-center font-bold bg-orange-50/80 whitespace-nowrap">Total</th>
                                    {/* Diff Subheads */}
                                    <th className="p-1.5 text-center font-bold text-slate-800 bg-slate-100 whitespace-nowrap">PAY</th>
                                    {isDue6thCPC && <th className="p-1.5 text-center font-bold text-slate-800 bg-slate-100 whitespace-nowrap">G.P</th>}
                                    {includeDA && <th className="p-1.5 text-center font-bold text-slate-800 bg-slate-100 whitespace-nowrap">DA</th>}
                                    {includeHRA && <th className="p-1.5 text-center font-bold text-slate-800 bg-slate-100 whitespace-nowrap">HRA</th>}
                                    {includeTA && <th className="p-1.5 text-center font-bold text-slate-800 bg-slate-100 whitespace-nowrap">TA</th>}
                                    {customColumns.map(c => <th key={`diff-th-${c.id}`} className="p-1.5 text-center font-bold text-slate-800 bg-slate-100 whitespace-nowrap">{c.label.toUpperCase()}</th>)}
                                    {category === 'NPS' && (
                                        <th className="p-1.5 text-center font-bold text-slate-800 bg-slate-100 whitespace-nowrap">NPS 14%</th>
                                    )}
                                    <th className="p-1.5 text-center font-extrabold text-orange-950 bg-[#fed7aa] whitespace-nowrap">
                                        TOTAL AMOUNT
                                    </th>
                                    <th className="p-1.5 text-center font-extrabold text-emerald-950 bg-[#dcfce7] whitespace-nowrap">
                                        GROSS AMOUNT
                                    </th>
                                    {category === 'NPS' && <th className="p-1.5 bg-white"></th>}
                                    <th className="p-1.5 bg-[#dcfce7]"></th>
                                </tr>
                            </thead>
                            <tbody className="text-slate-700">
                                {visibleResults.map((row, idx) => (
                                    <tr key={idx} className={`hover:bg-blue-50/40 transition-colors ${row.isIncrementMonth ? 'bg-amber-50/40 font-medium' : row.isSplitPeriod ? 'bg-sky-50/30' : 'bg-white'}`}>
                                        <td className="p-2 text-center text-slate-500 tabular-nums">{idx + 1}</td>
                                        <td className="p-2 font-semibold text-slate-800 whitespace-nowrap text-center sticky left-0 z-10 bg-inherit shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)]">
                                            {row.isSplitPeriod ? (
                                                <div className="flex flex-col items-center justify-center whitespace-normal leading-tight">
                                                    <span className="font-bold text-blue-950 text-[11px]">
                                                        {row.startDateDMY}
                                                    </span>
                                                    <span className="text-[10px] text-slate-500">to</span>
                                                    <span className="font-bold text-blue-950 text-[11px]">
                                                        {row.endDateDMY}
                                                    </span>
                                                    <span className="text-[10px] text-blue-700 font-semibold bg-blue-100/70 px-1.5 py-0.5 rounded mt-0.5 inline-block">
                                                        {row.days} days
                                                    </span>
                                                </div>
                                            ) : (
                                                <span>{row.periodLabel || (row.label ? row.label.replace(' (INC)', '') : '')}</span>
                                            )}
                                            {row.isIncrementMonth && (
                                                <span className="ml-1.5 text-[9px] bg-amber-200 text-amber-900 font-bold px-1.5 py-0.5 rounded">
                                                    INC
                                                </span>
                                            )}
                                        </td>
                                        {/* Due */}
                                        <td className="p-2 text-center whitespace-nowrap tabular-nums">{formatINR(row.due.pay)}</td>
                                        {isDue6thCPC && (
                                            <>
                                                <td className="p-2 text-center whitespace-nowrap tabular-nums">{formatINR(row.due.gradePay || 0)}</td>
                                                <td className="p-2 text-center font-semibold bg-emerald-50/20 whitespace-nowrap tabular-nums">{formatINR(row.due.totalBasic ?? ((row.due.pay || 0) + (row.due.gradePay || 0)))}</td>
                                            </>
                                        )}
                                        {includeDA && (
                                            <td className="p-2 text-center whitespace-nowrap tabular-nums">{formatINR(row.due.da)} <span className="text-[9px] text-slate-400">({row.due.daRate}%)</span></td>
                                        )}
                                        {includeHRA && (
                                            <td className="p-2 text-center whitespace-nowrap tabular-nums">{formatINR(row.due.hra)}</td>
                                        )}
                                        {includeTA && (
                                            <td className="p-2 text-center whitespace-nowrap tabular-nums">{formatINR(row.due.ta)}</td>
                                        )}
                                        {customColumns.map(c => <td key={`due-td-${c.id}`} className="p-2 text-center whitespace-nowrap tabular-nums">{formatINR(row.due.custom?.[c.id] || 0)}</td>)}
                                        <td className="p-2 text-center font-semibold bg-emerald-50/40 text-slate-900 whitespace-nowrap tabular-nums">{formatINR(row.due.total)}</td>
                                        {/* Drawn */}
                                        <td className="p-2 text-center whitespace-nowrap tabular-nums">{formatINR(row.drawn.pay)}</td>
                                        {isDrawn6thCPC && (
                                            <>
                                                <td className="p-2 text-center whitespace-nowrap tabular-nums">{formatINR(row.drawn.gradePay || 0)}</td>
                                                <td className="p-2 text-center font-semibold bg-orange-50/20 whitespace-nowrap tabular-nums">{formatINR(row.drawn.totalBasic ?? ((row.drawn.pay || 0) + (row.drawn.gradePay || 0)))}</td>
                                            </>
                                        )}
                                        {includeDA && (
                                            <td className="p-2 text-center whitespace-nowrap tabular-nums">{formatINR(row.drawn.da)} <span className="text-[9px] text-slate-400">({row.drawn.daRate}%)</span></td>
                                        )}
                                        {includeHRA && (
                                            <td className="p-2 text-center whitespace-nowrap tabular-nums">{formatINR(row.drawn.hra)}</td>
                                        )}
                                        {includeTA && (
                                            <td className="p-2 text-center whitespace-nowrap tabular-nums">{formatINR(row.drawn.ta)}</td>
                                        )}
                                        {customColumns.map(c => <td key={`drawn-td-${c.id}`} className="p-2 text-center whitespace-nowrap tabular-nums">{formatINR(row.drawn.custom?.[c.id] || 0)}</td>)}
                                        <td className="p-2 text-center font-semibold bg-orange-50/40 text-slate-900 whitespace-nowrap tabular-nums">{formatINR(row.drawn.total)}</td>
                                        {/* Difference */}
                                        <td className="p-2 text-center font-medium whitespace-nowrap tabular-nums">{formatINR(row.diff.pay)}</td>
                                        {isDue6thCPC && (
                                            <td className="p-2 text-center font-medium whitespace-nowrap tabular-nums">{formatINR(row.diff.gradePay || 0)}</td>
                                        )}
                                        {includeDA && (
                                            <td className="p-2 text-center font-medium whitespace-nowrap tabular-nums">{formatINR(row.diff.da)}</td>
                                        )}
                                        {includeHRA && (
                                            <td className="p-2 text-center font-medium whitespace-nowrap tabular-nums">{formatINR(row.diff.hra)}</td>
                                        )}
                                        {includeTA && (
                                            <td className="p-2 text-center font-medium whitespace-nowrap tabular-nums">{formatINR(row.diff.ta)}</td>
                                        )}
                                        {customColumns.map(c => <td key={`diff-td-${c.id}`} className="p-2 text-center font-medium whitespace-nowrap tabular-nums">{formatINR(row.diff.custom?.[c.id] || 0)}</td>)}
                                        {category === 'NPS' && (
                                            <td className="p-2 text-center font-medium text-slate-800 whitespace-nowrap tabular-nums">{formatINR(row.nps14)}</td>
                                        )}
                                        <td className="p-2 text-center font-bold bg-[#fed7aa]/50 text-orange-950 whitespace-nowrap tabular-nums">{formatINR(row.totalAmount)}</td>
                                        <td className="p-2 text-center font-bold bg-[#dcfce7]/40 text-slate-800 whitespace-nowrap tabular-nums">{formatINR(row.grossAmount)}</td>
                                        {category === 'NPS' && (
                                            <td className="p-2 text-center font-semibold text-slate-800 whitespace-nowrap tabular-nums">{formatINR(row.dcps)}</td>
                                        )}
                                        <td className="p-2 text-center font-extrabold text-emerald-900 bg-emerald-50/50 whitespace-nowrap tabular-nums">{formatINR(row.finalAmount)}</td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot className="sticky bottom-0 z-20 bg-slate-200 font-extrabold text-slate-900">
                                <tr>
                                    <td colSpan={2} className="p-2.5 text-center sticky left-0 z-30 bg-slate-200 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.12)]">TOTAL (एकूण)</td>
                                    {/* Due Totals */}
                                    <td className="p-2.5 text-center whitespace-nowrap tabular-nums">{formatINR(summary.totalDuePay)}</td>
                                    {isDue6thCPC && (
                                        <>
                                            <td className="p-2.5 text-center whitespace-nowrap tabular-nums">{formatINR(summary.totalDueGP || 0)}</td>
                                            <td className="p-2.5 text-center bg-emerald-50/50 whitespace-nowrap tabular-nums">{formatINR(summary.totalDueTotalBasic ?? (summary.totalDuePay + (summary.totalDueGP || 0)))}</td>
                                        </>
                                    )}
                                    {includeDA && <td className="p-2.5 text-center whitespace-nowrap tabular-nums">{formatINR(summary.totalDueDA)}</td>}
                                    {includeHRA && <td className="p-2.5 text-center whitespace-nowrap tabular-nums">{formatINR(summary.totalDueHRA)}</td>}
                                    {includeTA && <td className="p-2.5 text-center whitespace-nowrap tabular-nums">{formatINR(summary.totalDueTA)}</td>}
                                    {customColumns.map(c => <td key={`tot-due-${c.id}`} className="p-2.5 text-center whitespace-nowrap tabular-nums">{formatINR(summary.totalDueCustom[c.id] || 0)}</td>)}
                                    <td className="p-2.5 text-center bg-emerald-100/80 whitespace-nowrap tabular-nums">{formatINR(summary.totalDue)}</td>
                                    {/* Drawn Totals */}
                                    <td className="p-2.5 text-center whitespace-nowrap tabular-nums">{formatINR(summary.totalDrawnPay)}</td>
                                    {isDrawn6thCPC && (
                                        <>
                                            <td className="p-2.5 text-center whitespace-nowrap tabular-nums">{formatINR(summary.totalDrawnGP || 0)}</td>
                                            <td className="p-2.5 text-center bg-orange-50/50 whitespace-nowrap tabular-nums">{formatINR(summary.totalDrawnTotalBasic ?? (summary.totalDrawnPay + (summary.totalDrawnGP || 0)))}</td>
                                        </>
                                    )}
                                    {includeDA && <td className="p-2.5 text-center whitespace-nowrap tabular-nums">{formatINR(summary.totalDrawnDA)}</td>}
                                    {includeHRA && <td className="p-2.5 text-center whitespace-nowrap tabular-nums">{formatINR(summary.totalDrawnHRA)}</td>}
                                    {includeTA && <td className="p-2.5 text-center whitespace-nowrap tabular-nums">{formatINR(summary.totalDrawnTA)}</td>}
                                    {customColumns.map(c => <td key={`tot-drawn-${c.id}`} className="p-2.5 text-center whitespace-nowrap tabular-nums">{formatINR(summary.totalDrawnCustom[c.id] || 0)}</td>)}
                                    <td className="p-2.5 text-center bg-orange-100/80 whitespace-nowrap tabular-nums">{formatINR(summary.totalDrawn)}</td>
                                    {/* Diff Totals */}
                                    <td className="p-2.5 text-center bg-[#86efac] text-black font-extrabold whitespace-nowrap tabular-nums">{formatINR(summary.totalDiffPay)}</td>
                                    {isDue6thCPC && (
                                        <td className="p-2.5 text-center bg-[#86efac] text-black font-extrabold whitespace-nowrap tabular-nums">{formatINR(summary.totalDiffGP || 0)}</td>
                                    )}
                                    {includeDA && (
                                        <td className="p-2.5 text-center bg-[#86efac] text-black font-extrabold whitespace-nowrap tabular-nums">{formatINR(summary.totalDiffDA)}</td>
                                    )}
                                    {includeHRA && (
                                        <td className="p-2.5 text-center bg-[#86efac] text-black font-extrabold whitespace-nowrap tabular-nums">{formatINR(summary.totalDiffHRA)}</td>
                                    )}
                                    {includeTA && (
                                        <td className="p-2.5 text-center bg-[#86efac] text-black font-extrabold whitespace-nowrap tabular-nums">{formatINR(summary.totalDiffTA)}</td>
                                    )}
                                    {customColumns.map(c => <td key={`tot-diff-${c.id}`} className="p-2.5 text-center bg-[#86efac] text-black font-extrabold whitespace-nowrap tabular-nums">{formatINR(summary.totalDiffCustom[c.id] || 0)}</td>)}
                                    {category === 'NPS' && (
                                        <td className="p-2.5 text-center bg-[#86efac] text-black font-extrabold whitespace-nowrap tabular-nums">{formatINR(summary.totalNPS14)}</td>
                                    )}
                                    <td className="p-2.5 text-center bg-[#fed7aa] text-black font-black whitespace-nowrap tabular-nums">{formatINR(summary.totalTotalAmount)}</td>
                                    <td className="p-2.5 text-center bg-[#f472b6] text-black font-black whitespace-nowrap tabular-nums">{formatINR(summary.totalGrossAmount || summary.totalDiff)}</td>
                                    {category === 'NPS' && (
                                        <td className="p-2.5 text-center bg-[#fef08a] text-[#dc2626] font-black whitespace-nowrap tabular-nums">{formatINR(summary.totalDCPS)}</td>
                                    )}
                                    <td className="p-2.5 text-center bg-[#fed7aa] text-black font-black whitespace-nowrap tabular-nums">{formatINR(summary.netPayable)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                )}

                {isTableExpanded && viewMode === 'grid' && (
                    <div className="p-4 sm:p-5 bg-slate-50/50 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 max-h-[650px] overflow-y-auto">
                        {visibleResults.map((row, idx) => (
                            <div
                                key={idx}
                                className={`rounded-xl border p-3.5 bg-white shadow-2xs space-y-3 ${
                                    row.isIncrementMonth
                                        ? 'border-amber-300 bg-amber-50/20'
                                        : 'border-slate-200'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                                    <div className="flex items-center gap-2">
                                        <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md tabular-nums">
                                            #{idx + 1}
                                        </span>
                                        <span className="font-extrabold text-sm text-slate-800">
                                            {row.periodLabel || (row.label ? row.label.replace(' (INC)', '') : '')}
                                        </span>
                                        {row.isSplitPeriod && (
                                            <span className="text-[10px] text-blue-700 font-semibold bg-blue-100 px-1.5 py-0.5 rounded">
                                                {row.days}d
                                            </span>
                                        )}
                                        {row.isIncrementMonth && (
                                            <span className="text-[10px] bg-amber-200 text-amber-900 font-bold px-1.5 py-0.5 rounded">
                                                INC
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-right">
                                        <span className="text-[10px] font-bold uppercase text-emerald-700 block leading-none">Net Payable</span>
                                        <span className="text-sm font-black text-emerald-800 tabular-nums">₹{formatINR(row.finalAmount)}</span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                                    <div className="rounded-lg bg-emerald-50/70 border border-emerald-200/70 p-2">
                                        <div className="text-[10px] font-bold text-emerald-700 uppercase">Due</div>
                                        <div className="font-extrabold text-slate-800 mt-0.5 tabular-nums">₹{formatINR(row.due.total)}</div>
                                        <div className="text-[10px] text-slate-500 mt-0.5 tabular-nums">Pay {formatINR(row.due.pay)}</div>
                                    </div>
                                    <div className="rounded-lg bg-orange-50/70 border border-orange-200/70 p-2">
                                        <div className="text-[10px] font-bold text-orange-700 uppercase">Drawn</div>
                                        <div className="font-extrabold text-slate-800 mt-0.5 tabular-nums">₹{formatINR(row.drawn.total)}</div>
                                        <div className="text-[10px] text-slate-500 mt-0.5 tabular-nums">Pay {formatINR(row.drawn.pay)}</div>
                                    </div>
                                    <div className="rounded-lg bg-indigo-50/70 border border-indigo-200/70 p-2">
                                        <div className="text-[10px] font-bold text-indigo-700 uppercase">Diff</div>
                                        <div className="font-extrabold text-indigo-900 mt-0.5 tabular-nums">₹{formatINR(row.grossAmount)}</div>
                                        {category === 'NPS' && (
                                            <div className="text-[10px] text-amber-700 font-semibold mt-0.5 tabular-nums">DCPS {formatINR(row.dcps)}</div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {isTableExpanded && results.length > 60 && (
                    <div className="flex items-center justify-center gap-3 p-3 bg-slate-50 border-t border-slate-200">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setShowAllRows((prev) => !prev)}
                            className="text-xs font-bold text-indigo-700 border-indigo-200 bg-white hover:bg-indigo-50 cursor-pointer"
                        >
                            {showAllRows
                                ? `Show First 50 Rows (Faster Scrolling)`
                                : `Show All ${results.length} Rows (Currently showing 50 of ${results.length})`}
                        </Button>
                    </div>
                )}
            </Card>
        </div>
    );
};

export default React.memo(ArrearsPreviewSection);
