"use client";

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Building, Wallet, CheckCircle2, AlertCircle, Sparkles, Layers, Plus, Trash2, CalendarCheck2 } from "lucide-react";
import {
    calculateAdvancedEMILogic,
    calculateLoanEligibility,
    type AdvancedEMIResult,
    type EligibilityResult,
    type LoanPrepayment,
} from '@/utils/financeCalculations';

function formatMonthsToYearsMonths(totalMonths: number): string {
    const yrs = Math.floor(totalMonths / 12);
    const mos = totalMonths % 12;
    const parts: string[] = [];
    if (yrs > 0) parts.push(`${yrs} ${yrs === 1 ? 'Year' : 'Years'}`);
    if (mos > 0 || parts.length === 0) parts.push(`${mos} ${mos === 1 ? 'Month' : 'Months'}`);
    return parts.join(' ');
}

function getTodayDateString(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export default function LoanPage() {
    const [emiInput, setEmiInput] = useState({
        principal: '4000000',
        rate: '8.5',
        tenureYears: '20',
        tenureMonths: '0',
        startDate: getTodayDateString(),
    });
    const [prepayments, setPrepayments] = useState<LoanPrepayment[]>([]);
    const [emiResult, setEmiResult] = useState<AdvancedEMIResult | null>(() => {
        return calculateAdvancedEMILogic(4000000, 8.5, 20, 0, getTodayDateString(), []);
    });
    const [scheduleView, setScheduleView] = useState<'yearly' | 'monthly12' | 'all'>('yearly');

    // Eligibility State
    const [eligInput, setEligInput] = useState({ income: '85000', existingEMI: '12000', rate: '8.5', tenure: '20' });
    const [eligResult, setEligResult] = useState<EligibilityResult | null>(() => {
        return calculateLoanEligibility(85000, 12000, 8.5, 20);
    });

    const recalculateEMI = (
        nextInput = emiInput,
        nextPrepayments = prepayments
    ) => {
        const yrs = Math.max(0, parseInt(nextInput.tenureYears, 10) || 0);
        const mos = Math.max(0, Math.min(11, parseInt(nextInput.tenureMonths, 10) || 0));
        const res = calculateAdvancedEMILogic(
            parseFloat(nextInput.principal) || 0,
            parseFloat(nextInput.rate) || 0,
            yrs,
            mos,
            nextInput.startDate,
            nextPrepayments
        );
        setEmiResult(res);
    };

    const handleEMIChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const next = { ...emiInput, [e.target.name]: e.target.value };
        setEmiInput(next);
    };

    const handleEligChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setEligInput({ ...eligInput, [e.target.name]: e.target.value });
    };

    const runEMI = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        recalculateEMI(emiInput, prepayments);
    };

    const addPrepaymentRow = () => {
        const next: LoanPrepayment[] = [
            ...prepayments,
            {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                date: emiInput.startDate || getTodayDateString(),
                amount: 100000,
            },
        ];
        setPrepayments(next);
        recalculateEMI(emiInput, next);
    };

    const updatePrepaymentRow = (id: string, field: 'date' | 'amount', value: string) => {
        const next = prepayments.map((row) =>
            row.id === id
                ? { ...row, [field]: field === 'amount' ? Math.max(0, parseFloat(value) || 0) : value }
                : row
        );
        setPrepayments(next);
        recalculateEMI(emiInput, next);
    };

    const removePrepaymentRow = (id: string) => {
        const next = prepayments.filter((row) => row.id !== id);
        setPrepayments(next);
        recalculateEMI(emiInput, next);
    };

    const runElig = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        const res = calculateLoanEligibility(
            parseFloat(eligInput.income) || 0,
            parseFloat(eligInput.existingEMI) || 0,
            parseFloat(eligInput.rate) || 0,
            parseFloat(eligInput.tenure) || 0
        );
        setEligResult(res);
    };

    const loadEmiPreset = (p: string, r: string, yrs: string, mos = '0') => {
        const next = { ...emiInput, principal: p, rate: r, tenureYears: yrs, tenureMonths: mos };
        setEmiInput(next);
        recalculateEMI(next, prepayments);
    };

    const loadEligPreset = (inc: string, ex: string, r: string, t: string) => {
        const next = { income: inc, existingEMI: ex, rate: r, tenure: t };
        setEligInput(next);
        setEligResult(calculateLoanEligibility(parseFloat(inc), parseFloat(ex), parseFloat(r), parseFloat(t)));
    };

    const yearlySchedule = React.useMemo(() => {
        if (!emiResult) return [];
        const map = new Map<
            number,
            { year: number; principalPaid: number; prepaymentPaid: number; interestPaid: number; endingBalance: number }
        >();
        emiResult.schedule.forEach((row) => {
            const yr = Math.ceil(row.month / 12);
            if (!map.has(yr)) {
                map.set(yr, { year: yr, principalPaid: 0, prepaymentPaid: 0, interestPaid: 0, endingBalance: row.balance });
            }
            const cur = map.get(yr)!;
            cur.principalPaid += row.principal;
            cur.prepaymentPaid += row.prepayment;
            cur.interestPaid += row.interest;
            cur.endingBalance = row.balance;
        });
        return Array.from(map.values());
    }, [emiResult]);

    const principalPct =
        emiResult && emiResult.totalPayment > 0
            ? ((emiResult.loanAmount) / emiResult.totalPayment) * 100
            : 0;
    const interestPct =
        emiResult && emiResult.totalPayment > 0
            ? (emiResult.totalInterest / emiResult.totalPayment) * 100
            : 0;

    return (
        <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8 font-sans">
            <div className="max-w-6xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-2 border-b border-gray-200">
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center justify-center sm:justify-start gap-3">
                        <Building size={28} className="text-blue-600 shrink-0" />
                        <span>Loan Management &amp; EMI Calculator</span>
                    </h1>
                </div>

                <Tabs defaultValue="emi" className="w-full">
                    <div className="flex justify-center mb-8">
                        <TabsList className="bg-white p-1 shadow-sm border border-gray-200 rounded-xl">
                            <TabsTrigger value="emi" className="px-8 py-2.5 rounded-lg data-[state=active]:bg-blue-600 data-[state=active]:text-white font-bold">
                                1. EMI &amp; Repayment Calculator
                            </TabsTrigger>
                            <TabsTrigger value="eligibility" className="px-8 py-2.5 rounded-lg data-[state=active]:bg-emerald-600 data-[state=active]:text-white font-bold">
                                2. Borrowing Eligibility
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    {/* EMI Content */}
                    <TabsContent value="emi" className="m-0 space-y-8">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            <Card className="lg:col-span-1 shadow-lg border-blue-50 h-fit">
                                <CardHeader className="bg-blue-50/70 border-b border-blue-100 py-4 flex flex-row items-center justify-between">
                                    <CardTitle className="text-base font-bold text-blue-900">Loan Parameters</CardTitle>
                                    <div className="flex gap-1.5">
                                        <Button variant="ghost" size="sm" onClick={() => loadEmiPreset('4000000', '8.5', '20', '0')} className="h-7 text-xs text-blue-700 hover:bg-blue-100 px-2">
                                            Home Loan
                                        </Button>
                                        <Button variant="ghost" size="sm" onClick={() => loadEmiPreset('800000', '9.0', '7', '0')} className="h-7 text-xs text-blue-700 hover:bg-blue-100 px-2">
                                            Car Loan
                                        </Button>
                                    </div>
                                </CardHeader>
                                <CardContent className="pt-6">
                                    <form onSubmit={runEMI} className="space-y-4">
                                        <div className="space-y-1.5">
                                            <Label className="text-slate-700 font-semibold text-sm">Loan Amount (₹)</Label>
                                            <Input name="principal" type="number" value={emiInput.principal} onChange={handleEMIChange} placeholder="Ex: 4000000" className="bg-gray-50 text-base font-semibold" required />
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label className="text-slate-700 font-semibold text-sm">Interest Rate (% p.a.)</Label>
                                            <Input name="rate" type="number" value={emiInput.rate} onChange={handleEMIChange} step="0.05" placeholder="Ex: 8.5" className="bg-gray-50 text-base" required />
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label className="text-slate-700 font-semibold text-sm">Loan Tenure (Years &amp; Months)</Label>
                                            <div className="grid grid-cols-2 gap-2">
                                                <div>
                                                    <Input name="tenureYears" type="number" min="0" value={emiInput.tenureYears} onChange={handleEMIChange} placeholder="Years" className="bg-gray-50 text-base" required />
                                                    <span className="text-[11px] text-slate-500">Years</span>
                                                </div>
                                                <div>
                                                    <Input name="tenureMonths" type="number" min="0" max="11" value={emiInput.tenureMonths} onChange={handleEMIChange} placeholder="Months" className="bg-gray-50 text-base" />
                                                    <span className="text-[11px] text-slate-500">Months (0-11)</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label className="text-slate-700 font-semibold text-sm">Loan Start Date</Label>
                                            <Input name="startDate" type="date" value={emiInput.startDate} onChange={handleEMIChange} className="bg-gray-50 text-sm" required />
                                        </div>

                                        {/* Extra Repayment / Prepayment with Date */}
                                        <div className="pt-2 border-t border-slate-100 space-y-2.5">
                                            <div className="flex items-center justify-between">
                                                <Label className="text-slate-800 font-bold text-xs uppercase tracking-wide">
                                                    Extra Repayments (With Date)
                                                </Label>
                                                <Button type="button" variant="outline" size="sm" onClick={addPrepaymentRow} className="h-7 text-xs gap-1 text-emerald-700 border-emerald-200 hover:bg-emerald-50">
                                                    <Plus size={13} /> Add Repayment
                                                </Button>
                                            </div>

                                            {prepayments.length === 0 ? (
                                                <p className="text-[11px] text-slate-500">
                                                    Add lump-sum repayments with dates to see how early your loan closes.
                                                </p>
                                            ) : (
                                                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                                                    {prepayments.map((prep, idx) => (
                                                        <div key={prep.id} className="p-2.5 bg-emerald-50/60 border border-emerald-200 rounded-lg space-y-2">
                                                            <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-900">
                                                                <span>Repayment #{idx + 1}</span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => removePrepaymentRow(prep.id)}
                                                                    className="text-rose-600 hover:text-rose-700"
                                                                    title="Remove repayment"
                                                                >
                                                                    <Trash2 size={14} />
                                                                </button>
                                                            </div>
                                                            <div className="grid grid-cols-2 gap-2">
                                                                <div>
                                                                    <span className="text-[10px] text-slate-600 block mb-0.5">Date</span>
                                                                    <Input
                                                                        type="date"
                                                                        value={prep.date}
                                                                        onChange={(e) => updatePrepaymentRow(prep.id, 'date', e.target.value)}
                                                                        className="h-8 text-xs bg-white px-2"
                                                                    />
                                                                </div>
                                                                <div>
                                                                    <span className="text-[10px] text-slate-600 block mb-0.5">Amount (₹)</span>
                                                                    <Input
                                                                        type="number"
                                                                        min="0"
                                                                        value={prep.amount || ''}
                                                                        onChange={(e) => updatePrepaymentRow(prep.id, 'amount', e.target.value)}
                                                                        placeholder="100000"
                                                                        className="h-8 text-xs bg-white px-2"
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold h-12 rounded-xl text-base shadow-lg shadow-blue-500/20">
                                            Calculate EMI &amp; Closure
                                        </Button>
                                    </form>
                                </CardContent>
                            </Card>

                            <div className="lg:col-span-2">
                                {emiResult ? (
                                    <div className="space-y-6">
                                        {/* Top KPI Cards */}
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            <Card className="bg-white p-5 shadow-sm border border-gray-200 flex flex-col justify-center">
                                                <div className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">Monthly EMI</div>
                                                <div className="text-3xl font-black text-blue-900">₹ {Math.round(emiResult.emi).toLocaleString('en-IN')}</div>
                                                <div className="text-xs text-gray-500 mt-1">
                                                    {emiResult.actualMonths} of {emiResult.originalMonths} installments
                                                </div>
                                            </Card>

                                            <Card className="bg-white p-5 shadow-sm border border-rose-100 flex flex-col justify-center">
                                                <div className="text-rose-600 text-xs font-bold uppercase tracking-wider mb-1">Total Interest Paid</div>
                                                <div className="text-3xl font-black text-rose-600">₹ {Math.round(emiResult.totalInterest).toLocaleString('en-IN')}</div>
                                                <div className="text-xs text-rose-500 font-medium mt-1">{interestPct.toFixed(1)}% of total payout</div>
                                            </Card>

                                            <Card className="bg-gradient-to-br from-blue-700 via-indigo-700 to-slate-900 text-white p-5 shadow-xl flex flex-col justify-center rounded-xl">
                                                <div className="text-blue-200 text-xs font-bold uppercase tracking-wider mb-1">Loan Closure Time</div>
                                                <div className="text-2xl font-black">{formatMonthsToYearsMonths(emiResult.actualMonths)}</div>
                                                <div className="text-xs text-blue-200 mt-1 flex items-center gap-1">
                                                    <CalendarCheck2 size={13} /> Closes on {emiResult.actualClosureLabel}
                                                </div>
                                            </Card>
                                        </div>

                                        {/* Early Closure Savings Banner when Prepayments reduce tenure/interest */}
                                        {(emiResult.monthsSaved > 0 || emiResult.interestSaved > 0) && (
                                            <Card className="bg-emerald-50 border-emerald-200 p-4 shadow-sm">
                                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                    <div className="space-y-1">
                                                        <div className="text-sm font-bold text-emerald-900 flex items-center gap-2">
                                                            <CheckCircle2 size={18} className="text-emerald-600" />
                                                            Early Loan Closure Impact
                                                        </div>
                                                        <p className="text-xs text-emerald-800">
                                                            With ₹ {Math.round(emiResult.totalPrepayment).toLocaleString('en-IN')} extra repayment, your loan closes{' '}
                                                            <strong>{formatMonthsToYearsMonths(emiResult.monthsSaved)}</strong> early ({emiResult.actualClosureLabel} instead of {emiResult.originalClosureLabel}).
                                                        </p>
                                                    </div>
                                                    <div className="bg-white border border-emerald-200 rounded-lg px-4 py-2 text-right shrink-0">
                                                        <div className="text-[11px] font-semibold text-emerald-700 uppercase">Interest Saved</div>
                                                        <div className="text-xl font-black text-emerald-700">₹ {Math.round(emiResult.interestSaved).toLocaleString('en-IN')}</div>
                                                    </div>
                                                </div>
                                            </Card>
                                        )}

                                        {/* Proportion Bar */}
                                        <Card className="p-4 bg-white border border-gray-200 shadow-sm">
                                            <div className="flex flex-wrap justify-between items-center text-xs font-bold text-gray-600 mb-2 gap-2">
                                                <span>Principal: ₹ {Math.round(emiResult.loanAmount).toLocaleString('en-IN')} ({principalPct.toFixed(1)}%)</span>
                                                <span className="text-rose-600">Interest: ₹ {Math.round(emiResult.totalInterest).toLocaleString('en-IN')} ({interestPct.toFixed(1)}%)</span>
                                                <span className="text-slate-800">Total Paid: ₹ {Math.round(emiResult.totalPayment).toLocaleString('en-IN')}</span>
                                            </div>
                                            <div className="w-full bg-slate-200 h-3.5 rounded-full overflow-hidden flex">
                                                <div style={{ width: `${principalPct}%` }} className="bg-blue-600 h-full"></div>
                                                <div style={{ width: `${interestPct}%` }} className="bg-rose-500 h-full"></div>
                                            </div>
                                        </Card>

                                        {/* Amortization Schedule */}
                                        <Card className="border-gray-200 shadow-sm overflow-hidden">
                                            <div className="p-4 bg-gray-50 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                <div className="font-bold text-gray-800 text-sm flex items-center gap-2">
                                                    <Layers size={18} className="text-blue-600" /> Repayment Amortization Schedule
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <Button
                                                        variant={scheduleView === 'yearly' ? 'default' : 'outline'}
                                                        size="sm"
                                                        onClick={() => setScheduleView('yearly')}
                                                        className={`h-7 text-xs ${scheduleView === 'yearly' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}
                                                    >
                                                        Yearly Summary
                                                    </Button>
                                                    <Button
                                                        variant={scheduleView === 'monthly12' ? 'default' : 'outline'}
                                                        size="sm"
                                                        onClick={() => setScheduleView('monthly12')}
                                                        className={`h-7 text-xs ${scheduleView === 'monthly12' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}
                                                    >
                                                        First 12 Months
                                                    </Button>
                                                    <Button
                                                        variant={scheduleView === 'all' ? 'default' : 'outline'}
                                                        size="sm"
                                                        onClick={() => setScheduleView('all')}
                                                        className={`h-7 text-xs ${scheduleView === 'all' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}
                                                    >
                                                        All Months
                                                    </Button>
                                                </div>
                                            </div>
                                            <CardContent className="p-0 overflow-x-auto max-h-[420px] overflow-y-auto">
                                                {scheduleView === 'yearly' ? (
                                                    <table className="w-full text-sm text-left">
                                                        <thead className="bg-gray-100 border-b text-gray-600 uppercase text-xs font-bold sticky top-0">
                                                            <tr>
                                                                <th className="px-4 py-3">Year</th>
                                                                <th className="px-4 py-3">Principal Paid</th>
                                                                <th className="px-4 py-3">Extra Paid</th>
                                                                <th className="px-4 py-3">Interest Paid</th>
                                                                <th className="px-4 py-3 text-right">Ending Balance</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-gray-100">
                                                            {yearlySchedule.map((row) => (
                                                                <tr key={row.year} className="hover:bg-blue-50/40 transition-colors">
                                                                    <td className="px-4 py-2.5 font-bold text-gray-900">Year {row.year}</td>
                                                                    <td className="px-4 py-2.5 text-blue-700 font-medium">₹ {Math.round(row.principalPaid).toLocaleString('en-IN')}</td>
                                                                    <td className="px-4 py-2.5 text-emerald-700 font-semibold">
                                                                        {row.prepaymentPaid > 0 ? `₹ ${Math.round(row.prepaymentPaid).toLocaleString('en-IN')}` : '-'}
                                                                    </td>
                                                                    <td className="px-4 py-2.5 text-rose-600 font-medium">+ ₹ {Math.round(row.interestPaid).toLocaleString('en-IN')}</td>
                                                                    <td className="px-4 py-2.5 text-right font-black text-gray-900">₹ {Math.round(row.endingBalance).toLocaleString('en-IN')}</td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                ) : (
                                                    <table className="w-full text-sm text-left">
                                                        <thead className="bg-gray-100 border-b text-gray-600 uppercase text-xs font-bold sticky top-0">
                                                            <tr>
                                                                <th className="px-4 py-3">Month / Date</th>
                                                                <th className="px-4 py-3">EMI (₹)</th>
                                                                <th className="px-4 py-3">Principal (₹)</th>
                                                                <th className="px-4 py-3">Extra Paid</th>
                                                                <th className="px-4 py-3">Interest (₹)</th>
                                                                <th className="px-4 py-3 text-right">Balance (₹)</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-gray-100">
                                                            {(scheduleView === 'monthly12' ? emiResult.schedule.slice(0, 12) : emiResult.schedule).map((row) => (
                                                                <tr
                                                                    key={row.month}
                                                                    className={row.prepayment > 0 ? "bg-emerald-50/60" : "hover:bg-gray-50 transition-colors"}
                                                                >
                                                                    <td className="px-4 py-2.5 font-bold text-gray-900 whitespace-nowrap">
                                                                        M{row.month} <span className="text-xs font-normal text-slate-500">({row.dateLabel})</span>
                                                                    </td>
                                                                    <td className="px-4 py-2.5 text-gray-700 font-medium">₹ {Math.round(row.emi).toLocaleString('en-IN')}</td>
                                                                    <td className="px-4 py-2.5 text-blue-700 font-medium">₹ {Math.round(row.principal).toLocaleString('en-IN')}</td>
                                                                    <td className="px-4 py-2.5 text-emerald-700 font-bold">
                                                                        {row.prepayment > 0 ? `₹ ${Math.round(row.prepayment).toLocaleString('en-IN')}` : '-'}
                                                                    </td>
                                                                    <td className="px-4 py-2.5 text-rose-500 font-medium">+ ₹ {Math.round(row.interest).toLocaleString('en-IN')}</td>
                                                                    <td className="px-4 py-2.5 text-right font-black text-gray-900">₹ {Math.round(row.balance).toLocaleString('en-IN')}</td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                )}
                                            </CardContent>
                                        </Card>
                                    </div>
                                ) : (
                                    <div className="h-full bg-white flex flex-col items-center justify-center p-12 rounded-3xl border-2 border-dashed border-gray-200">
                                        <Wallet size={48} className="text-gray-200 mb-2" />
                                        <p className="text-gray-400 font-medium">Input parameters to see repayment schedule</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </TabsContent>

                    {/* Eligibility Content */}
                    <TabsContent value="eligibility" className="m-0 space-y-8">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            <Card className="lg:col-span-1 shadow-lg border-emerald-50">
                                <CardHeader className="bg-emerald-50/70 font-bold border-b border-emerald-100 py-4 flex flex-row items-center justify-between">
                                    <CardTitle className="text-base text-emerald-950 font-bold">Eligibility Criteria</CardTitle>
                                    <Button variant="ghost" size="sm" onClick={() => loadEligPreset('85000', '12000', '8.5', '20')} className="h-7 text-xs text-emerald-700 hover:bg-emerald-100 px-2">
                                        <Sparkles size={12} className="mr-1 text-amber-500" /> Sample Profile
                                    </Button>
                                </CardHeader>
                                <CardContent className="pt-6">
                                    <form onSubmit={runElig} className="space-y-5">
                                        <div className="space-y-2">
                                            <Label className="text-slate-700 font-semibold text-sm">Monthly Net Income (₹)</Label>
                                            <Input name="income" type="number" value={eligInput.income} onChange={handleEligChange} placeholder="Ex: 85000" className="bg-gray-50 text-base font-semibold" required />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-slate-700 font-semibold text-sm">Existing Monthly EMIs (₹)</Label>
                                            <Input name="existingEMI" type="number" value={eligInput.existingEMI} onChange={handleEligChange} placeholder="0" className="bg-gray-50 text-base" />
                                            <p className="text-xs text-gray-500">Existing loans reduce your repayment headroom</p>
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-slate-700 font-semibold text-sm">Expected Interest Rate (%)</Label>
                                            <Input name="rate" type="number" value={eligInput.rate} onChange={handleEligChange} step="0.05" placeholder="Ex: 8.5" className="bg-gray-50 text-base" required />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-slate-700 font-semibold text-sm">Desired Tenure (Years)</Label>
                                            <Input name="tenure" type="number" value={eligInput.tenure} onChange={handleEligChange} placeholder="Ex: 20" className="bg-gray-50 text-base" required />
                                        </div>
                                        <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-12 rounded-xl text-base shadow-lg shadow-emerald-500/20">
                                            Check Borrowing Capacity
                                        </Button>
                                    </form>
                                </CardContent>
                            </Card>

                            <div className="lg:col-span-2">
                                {eligResult ? (
                                    <div className="space-y-6">
                                        <Card className="bg-gradient-to-br from-emerald-700 via-teal-700 to-slate-900 text-white p-8 rounded-3xl shadow-xl flex items-center justify-between">
                                            <div>
                                                <div className="text-teal-200 font-bold text-xs uppercase tracking-widest mb-1">Max Eligible Loan Sanction</div>
                                                <div className="text-5xl font-black">₹ {Math.round(eligResult.eligibleLoan).toLocaleString('en-IN')}</div>
                                                <div className="text-xs text-teal-200 mt-2 font-medium">At {eligResult.interestRate}% interest for {eligResult.tenure} years tenure</div>
                                            </div>
                                            <CheckCircle2 size={64} className="text-teal-200/30 hidden sm:block" />
                                        </Card>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <Card className="bg-white p-5 shadow-sm border border-gray-200">
                                                <div className="text-gray-500 text-xs font-bold mb-1 uppercase">Max Monthly Installment Capacity</div>
                                                <div className="text-3xl font-black text-gray-900 mb-1">₹ {Math.round(eligResult.maxEMI).toLocaleString('en-IN')}</div>
                                                <div className="text-xs text-gray-500 flex items-center gap-1 mt-2"><AlertCircle size={13} className="text-emerald-600" /> Based on 60% Debt-Service Ratio (DSR)</div>
                                            </Card>

                                            <Card className="bg-white p-5 shadow-sm border border-gray-200 divide-y divide-gray-100 text-sm">
                                                {[
                                                    { label: "Net Monthly Income", val: eligResult.monthlyIncome },
                                                    { label: "Existing Ongoing EMIs", val: eligResult.existingEMI },
                                                    { label: "Available Disposable Income", val: eligResult.monthlyIncome - eligResult.existingEMI }
                                                ].map((item, i) => (
                                                    <div key={i} className="flex justify-between items-center py-2">
                                                        <span className="text-gray-600 font-medium">{item.label}</span>
                                                        <span className="font-bold text-gray-900">₹ {item.val.toLocaleString('en-IN')}</span>
                                                    </div>
                                                ))}
                                            </Card>
                                        </div>

                                        <div className="p-4 bg-blue-50/80 border-l-4 border-blue-500 rounded-lg text-xs text-blue-900 font-medium leading-relaxed">
                                            <strong>Banking Norm Note:</strong> The borrowing eligibility calculation applies the standard 60% Fixed Obligation to Income Ratio (FOIR/DSR) practiced by State Bank of India (SBI) and leading scheduled commercial banks for permanent State Government employees.
                                        </div>
                                    </div>
                                ) : (
                                    <div className="h-full bg-white flex flex-col items-center justify-center p-12 rounded-3xl border-2 border-dashed border-gray-200">
                                        <AlertCircle size={48} className="text-gray-200 mb-2" />
                                        <p className="text-gray-400 font-medium">Select criteria to determine borrowing limits</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}
