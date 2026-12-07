"use client";

import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Landmark, TrendingDown, Trash2, PauseCircle } from "lucide-react";
import ComponentInputGroup from './ComponentInputGroup';
import { DateInput } from "@/components/ui/date-input";
import { getMaharashtraDARate, getMaharashtraHRARate, getMaharashtra6thCPCHRARate, normalizeDateStr } from '@/utils/arrearsCalculations';

interface DueDrawnProps {
    type: 'due' | 'drawn';
    title: string;
    subtitle: string;
    components: any;
    updateComponent: (type: string, key: string, idx: number, field: string, val: any) => void;
    autoDAMaharashtra: boolean;
    autoHRAMaharashtra: boolean;
    fromMonth: string;
    toMonth?: string;
    cityCategory: string;
    customColumns: any[];
    promotionPeriods: any[];
    updatePromotionPeriod: (type: string, idx: number, field: string, val: any) => void;
    addPeriod: (type: string) => void;
    removePeriod?: (type: string, idx: number) => void;
    includeTA?: boolean;
    includeHRA?: boolean;
    includeDA?: boolean;
    incrementMonth?: string;
    incrementEnabled?: boolean;
    pauseIncrement?: boolean;
    pauseFrom?: string;
    pauseTo?: string;
    onToggleChange?: (key: string, val: any) => void;
    drawnIs6thPay?: boolean;
}

const DueDrawnCard: React.FC<DueDrawnProps> = ({ 
    type, 
    title, 
    subtitle, 
    components, 
    updateComponent, 
    autoDAMaharashtra,
    autoHRAMaharashtra,
    fromMonth,
    toMonth = '',
    cityCategory,
    customColumns = [], 
    promotionPeriods = [],
    updatePromotionPeriod,
    addPeriod,
    removePeriod,
    includeTA = true,
    includeHRA = true,
    includeDA = true,
    incrementMonth = 'July',
    incrementEnabled = true,
    pauseIncrement = false,
    pauseFrom = '',
    pauseTo = '',
    onToggleChange,
    drawnIs6thPay = false
}) => {
    const isDue = type === 'due';
    const Icon = isDue ? Landmark : TrendingDown;
    
    // Tailwind specific styling logic to replace custom CSS
    const cardBorderColor = isDue ? 'border-emerald-200 shadow-emerald-100' : 'border-orange-200 shadow-orange-100';
    const titleColor = 'text-white';
    const inputClass = isDue ? 'focus:ring-emerald-500 border-emerald-400' : 'focus:ring-orange-500 border-orange-400';
    const btnClass = isDue 
        ? 'text-white border-0 bg-emerald-600 hover:bg-emerald-700 w-auto font-bold shadow-sm min-h-9 h-auto py-2 px-4 text-xs sm:text-sm leading-snug rounded-lg transition-all cursor-pointer' 
        : 'text-white border-0 bg-[#ea580c] hover:bg-[#c2410c] w-auto font-bold shadow-sm min-h-9 h-auto py-2 px-4 text-xs sm:text-sm leading-snug rounded-lg transition-all cursor-pointer';

    const daAmt = components['daRate']?.[0]?.amount;
    const hraCityVal = components['hraRate']?.[0]?.amount || '';

    let startYear = new Date().getFullYear();
    let startMonth = new Date().getMonth() + 1;
    if (fromMonth) {
        const parts = fromMonth.split('-').map(Number);
        if (parts[0] && parts[1]) {
            startYear = parts[0];
            startMonth = parts[1];
        }
    }
    const startIso = normalizeDateStr(fromMonth, 1);
    const endIso = normalizeDateStr(toMonth, 28);
    const isPre2016Start = Boolean(startIso) && startIso < '2016-01-01';
    const hasPost2016Range = !endIso || endIso >= '2016-01-01';
    const is6thCPC = isPre2016Start || (!isDue && Boolean(drawnIs6thPay));
    const effectivePayCommission = is6thCPC ? '6th' : '7th';
    const effectiveDaForPreview = daAmt && !isNaN(parseFloat(daAmt))
        ? parseFloat(daAmt)
        : (autoDAMaharashtra ? getMaharashtraDARate(startMonth, startYear, effectivePayCommission) : 0);
    const rateX = is6thCPC ? getMaharashtra6thCPCHRARate('X') : getMaharashtraHRARate(startMonth, startYear, 'X', effectiveDaForPreview);
    const rateY = is6thCPC ? getMaharashtra6thCPCHRARate('Y') : getMaharashtraHRARate(startMonth, startYear, 'Y', effectiveDaForPreview);
    const rateZ = is6thCPC ? getMaharashtra6thCPCHRARate('Z') : getMaharashtraHRARate(startMonth, startYear, 'Z', effectiveDaForPreview);
    const globalCityRate = is6thCPC
        ? getMaharashtra6thCPCHRARate(cityCategory || 'Z')
        : getMaharashtraHRARate(startMonth, startYear, cityCategory || 'Z', effectiveDaForPreview);
    const labelColor = isDue ? 'text-emerald-700' : 'text-orange-600';
    const focusRing = isDue ? 'focus-within:ring-emerald-500 focus-within:border-emerald-500' : 'focus-within:ring-orange-500 focus-within:border-orange-500';
    const totalBasicPreview = (parseFloat(components.pay?.[0]?.amount) || 0) + (parseFloat(components.gradePay?.[0]?.amount) || 0);

    return (
        <Card className={`shadow-sm border-2 ${cardBorderColor} h-full flex flex-col rounded-xl overflow-hidden`}>
            <CardHeader className={`${isDue ? 'bg-emerald-600' : 'bg-[#ea580c]'} pb-4 pt-5 px-6`}>
                <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="flex items-start gap-4">
                        <div className="bg-white/20 p-3 rounded-lg mt-1">
                            <Icon size={28} className="text-white" strokeWidth={2} />
                        </div>
                        <div>
                            <CardTitle className={`text-xl font-extrabold uppercase tracking-wide ${titleColor} mb-1 drop-shadow-sm`}>{title}</CardTitle>
                            <p className="text-sm text-white/90 font-medium tracking-wider">
                                {subtitle}
                            </p>
                        </div>
                    </div>
                    {!isDue && hasPost2016Range && onToggleChange && (
                        <label
                            className={`flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-lg border cursor-pointer select-none transition-all shadow-xs ${
                                drawnIs6thPay
                                    ? 'bg-amber-100 text-amber-950 border-amber-300'
                                    : 'bg-white/15 text-white border-white/30 hover:bg-white/25'
                            }`}
                            title="Tick if salary was drawn under 6th Pay Commission (Pay Band + Grade Pay, 6th Pay DA, ₹10 increment rounding)"
                        >
                            <input
                                type="checkbox"
                                checked={drawnIs6thPay}
                                onChange={(e) => onToggleChange('drawnIs6thPay', e.target.checked)}
                                className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                            />
                            <span>6th Pay Commission</span>
                        </label>
                    )}
                </div>
            </CardHeader>
            <CardContent className="pt-8 px-6 flex-grow flex flex-col gap-5">
                <ComponentInputGroup 
                    type={type}
                    compKey="pay"
                    label="Basic Pay"
                    inputClass={inputClass}
                    items={components.pay}
                    updateComponent={updateComponent}
                    fromMonth={fromMonth}
                    cityCategory={cityCategory}
                    isAutoDA={false}
                    isAutoHRA={false}
                />

                {/* Annual Increment & Pause Control for Due/Drawn */}
                {incrementMonth !== 'None' && onToggleChange && (
                    <div className={`rounded-lg border p-3 space-y-2.5 ${isDue ? 'bg-emerald-50/40 border-emerald-200' : 'bg-orange-50/40 border-orange-200'}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={incrementEnabled}
                                    onChange={(e) => onToggleChange(`${type}IncrementEnabled`, e.target.checked)}
                                    className={`w-4 h-4 rounded cursor-pointer ${isDue ? 'accent-emerald-600' : 'accent-orange-600'}`}
                                />
                                <span>Annual Increment ({incrementMonth})</span>
                                {!incrementEnabled && (
                                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                                        Constant Pay
                                    </span>
                                )}
                            </label>

                            {incrementEnabled && (
                                <label className={`flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-md border cursor-pointer select-none transition-colors ${
                                    pauseIncrement
                                        ? 'bg-amber-100 text-amber-900 border-amber-300'
                                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                }`}>
                                    <input
                                        type="checkbox"
                                        checked={pauseIncrement}
                                        onChange={(e) => onToggleChange(`${type}PauseIncrement`, e.target.checked)}
                                        className="w-3.5 h-3.5 accent-amber-600 cursor-pointer"
                                    />
                                    <PauseCircle size={13} className={pauseIncrement ? 'text-amber-700' : 'text-slate-400'} />
                                    <span>{pauseIncrement ? 'Increment Paused' : 'Pause Increment'}</span>
                                </label>
                            )}
                        </div>

                        {incrementEnabled && pauseIncrement && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 border-t border-amber-200/70">
                                <div>
                                    <label className="text-[10px] font-semibold text-amber-900 block mb-1">
                                        Pause From (रोखलेला दिनांक)
                                    </label>
                                    <DateInput
                                        value={pauseFrom}
                                        onChange={(e) => onToggleChange(`${type}PauseFrom`, e.target.value)}
                                        placeholder="DD/MM/YYYY"
                                        className="bg-white border-amber-300 text-xs md:text-xs font-medium pl-2.5 pr-8 py-1 h-8"
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] font-semibold text-amber-900 block mb-1">
                                        Pause To / Release (मोकळा दिनांक)
                                    </label>
                                    <DateInput
                                        value={pauseTo}
                                        onChange={(e) => onToggleChange(`${type}PauseTo`, e.target.value)}
                                        placeholder="DD/MM/YYYY (Optional)"
                                        className="bg-white border-amber-300 text-xs md:text-xs font-medium pl-2.5 pr-8 py-1 h-8"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}
                
                {is6thCPC && (
                    <div className="space-y-2.5">
                        <ComponentInputGroup
                            type={type}
                            compKey="gradePay"
                            label="Grade Pay (G.P)"
                            inputClass={inputClass}
                            items={components.gradePay}
                            updateComponent={updateComponent}
                            fromMonth={fromMonth}
                            cityCategory={cityCategory}
                            isAutoDA={false}
                            isAutoHRA={false}
                        />
                        <div className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs ${
                            isDue ? 'bg-emerald-50 border-emerald-200' : 'bg-orange-50 border-orange-200'
                        }`}>
                            <span className={`font-bold uppercase tracking-wider ${isDue ? 'text-emerald-800' : 'text-orange-800'}`}>
                                Total Basic (Pay + G.P.)
                            </span>
                            <span className={`font-black text-sm tabular-nums ${isDue ? 'text-emerald-950' : 'text-orange-950'}`}>
                                ₹{totalBasicPreview.toLocaleString('en-IN')}
                            </span>
                        </div>
                    </div>
                )}

                {includeDA && (
                    <ComponentInputGroup 
                        type={type}
                        compKey="daRate"
                        label={`DA Rate ${autoDAMaharashtra ? (is6thCPC ? '(Auto 6th Pay)' : '(Auto)') : ''}`}
                        inputClass={inputClass}
                        items={components.daRate}
                        updateComponent={updateComponent}
                        fromMonth={fromMonth}
                        cityCategory={cityCategory}
                        isAutoDA={autoDAMaharashtra}
                        isAutoHRA={false}
                        payCommission={effectivePayCommission}
                    />
                )}

                {includeHRA && (
                    <div className="relative pt-4">
                        <div className="absolute top-0 left-2 z-10 px-1 bg-white">
                            <span className={`text-xs font-bold uppercase tracking-wider ${labelColor}`}>
                                HRA City {autoHRAMaharashtra ? '(Auto %)' : ''}
                            </span>
                        </div>
                        <div className={`relative flex items-center bg-transparent border-2 rounded-lg transition-all ${focusRing} ${inputClass}`}>
                            <select
                                value={hraCityVal === 'X' || hraCityVal === 'Y' || hraCityVal === 'Z' ? hraCityVal : ''}
                                onChange={(e) => updateComponent(type, 'hraRate', 0, 'amount', e.target.value)}
                                className="w-full bg-transparent border-none text-base font-semibold text-gray-800 focus:outline-none py-3.5 px-4 cursor-pointer"
                            >
                                <option value="">Default ({cityCategory || 'Z'} City — {globalCityRate}%)</option>
                                <option value="X">X City (Metro — {rateX}%)</option>
                                <option value="Y">Y City ({rateY}%)</option>
                                <option value="Z">Z City ({rateZ}%)</option>
                            </select>
                        </div>
                    </div>
                )}

                {includeTA && (
                    <ComponentInputGroup 
                        type={type}
                        compKey="ta"
                        label="Transport Allowance (TA)"
                        inputClass={inputClass}
                        items={components.ta}
                        updateComponent={updateComponent}
                        fromMonth={fromMonth}
                        cityCategory={cityCategory}
                        isAutoDA={false}
                        isAutoHRA={false}
                    />
                )}

                {customColumns.map(col => (
                    <ComponentInputGroup 
                        key={col.id}
                        type={type}
                        compKey={col.id}
                        label={col.label}
                        inputClass={inputClass}
                        items={components[col.id]}
                        updateComponent={updateComponent}
                        fromMonth={fromMonth}
                        cityCategory={cityCategory}
                        isAutoDA={false}
                        isAutoHRA={false}
                    />
                ))}
                
                {/* PROMOTION PERIODS UI */}
                {promotionPeriods && promotionPeriods.length > 0 && (
                    <div className="mt-4 space-y-3">
                        <div className="flex items-center justify-between flex-wrap gap-1">
                            <div className={`text-xs font-bold uppercase tracking-wider ${isDue ? 'text-emerald-700' : 'text-orange-700'}`}>
                                Promotion / Timebound Overrides (पदोन्नती / कालबद्ध)
                            </div>
                            <span className="text-[10px] text-slate-500 font-medium bg-slate-100 px-1.5 py-0.5 rounded">
                                Supports mid-month dates (e.g. 05/03/2021)
                            </span>
                        </div>
                        {promotionPeriods.map((period, idx) => (
                            <div key={idx} className={`p-3 bg-gray-50 border rounded-lg space-y-2 ${isDue ? 'border-emerald-200' : 'border-orange-200'} transition-all`}>
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <span className="text-xs font-bold text-gray-500">Period #{idx + 1}</span>
                                    <div className="flex items-center gap-2">
                                        <label className={`flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded border cursor-pointer select-none transition-colors ${
                                            period.pauseIncrement
                                                ? 'bg-amber-100 text-amber-900 border-amber-300'
                                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                        }`}>
                                            <input
                                                type="checkbox"
                                                checked={Boolean(period.pauseIncrement)}
                                                onChange={(e) => updatePromotionPeriod(type, idx, 'pauseIncrement', e.target.checked)}
                                                className="w-3 h-3 accent-amber-600 cursor-pointer"
                                            />
                                            <PauseCircle size={12} className={period.pauseIncrement ? 'text-amber-700' : 'text-slate-400'} />
                                            <span>{period.pauseIncrement ? 'Increment Paused' : 'Pause Increment'}</span>
                                        </label>
                                        {removePeriod && (
                                            <button
                                                type="button"
                                                onClick={() => removePeriod(type, idx)}
                                                className="text-red-400 hover:text-red-600 p-1 transition-colors cursor-pointer"
                                                title="Delete period"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
                                    <div className="col-span-2 sm:col-span-3">
                                        <label className="text-[10px] font-semibold text-gray-600 block mb-1">Effective Date (लागू दिनांक - DD/MM/YYYY)</label>
                                        <DateInput 
                                            value={period.from ? (period.from.length === 7 ? `${period.from}-01` : period.from) : ''} 
                                            onChange={(e) => updatePromotionPeriod(type, idx, 'from', e.target.value)} 
                                            className="bg-white border-gray-200 text-xs md:text-xs font-medium pl-2.5 pr-8 py-1.5 h-9"
                                        />
                                    </div>
                                    <div className="col-span-2 sm:col-span-3">
                                        <label className="text-[10px] font-semibold text-gray-600 block mb-1">New Basic (₹)</label>
                                        <input 
                                            type="number" 
                                            placeholder="Basic Pay" 
                                            value={period.pay ?? ''} 
                                            onChange={(e) => updatePromotionPeriod(type, idx, 'pay', e.target.value === '' ? '' : Number(e.target.value))} 
                                            className="w-full bg-white border border-gray-200 rounded-md px-2.5 py-1.5 h-9 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-opacity-50"
                                        />
                                    </div>
                                    {is6thCPC && (
                                        <div className="col-span-1 sm:col-span-2">
                                            <label className="text-[10px] font-semibold text-gray-600 block mb-1">Grade Pay (G.P ₹)</label>
                                            <input 
                                                type="number" 
                                                placeholder="G.P" 
                                                value={period.gradePay ?? ''} 
                                                onChange={(e) => updatePromotionPeriod(type, idx, 'gradePay', e.target.value === '' ? '' : Number(e.target.value))} 
                                                className="w-full bg-white border border-gray-200 rounded-md px-2.5 py-1.5 h-9 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-opacity-50"
                                            />
                                        </div>
                                    )}
                                    {includeDA && (
                                        <div className="col-span-1 sm:col-span-2">
                                            <label className="text-[10px] font-semibold text-gray-600 block mb-1">DA (%)</label>
                                            <input 
                                                type="number" 
                                                placeholder="DA %" 
                                                value={period.daRate ?? ''} 
                                                onChange={(e) => updatePromotionPeriod(type, idx, 'daRate', e.target.value === '' ? '' : Number(e.target.value))} 
                                                className="w-full bg-white border border-gray-200 rounded-md px-2.5 py-1.5 h-9 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-opacity-50"
                                            />
                                        </div>
                                    )}
                                    {includeHRA && (
                                        <div className="col-span-1 sm:col-span-2">
                                            <label className="text-[10px] font-semibold text-gray-600 block mb-1">HRA City</label>
                                            <select
                                                value={period.hraCity || ''}
                                                onChange={(e) => updatePromotionPeriod(type, idx, 'hraCity', e.target.value)}
                                                className="w-full bg-white border border-gray-200 rounded-md px-2 py-1.5 h-9 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-opacity-50 cursor-pointer"
                                            >
                                                <option value="">Same / Auto</option>
                                                <option value="X">X City</option>
                                                <option value="Y">Y City</option>
                                                <option value="Z">Z City</option>
                                            </select>
                                        </div>
                                    )}
                                    {includeTA && (
                                        <div className="col-span-1 sm:col-span-2">
                                            <label className="text-[10px] font-semibold text-gray-600 block mb-1">TA (₹)</label>
                                            <input 
                                                type="number" 
                                                placeholder="TA" 
                                                min={0}
                                                value={period.ta ?? ''} 
                                                onChange={(e) => updatePromotionPeriod(type, idx, 'ta', e.target.value === '' ? '' : Number(e.target.value))} 
                                                className="w-full bg-white border border-gray-200 rounded-md px-2.5 py-1.5 h-9 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-opacity-50"
                                            />
                                        </div>
                                    )}
                                    {customColumns.map(col => (
                                        <div key={col.id} className="col-span-1 sm:col-span-2">
                                            <label className="text-[10px] font-semibold text-gray-600 block mb-1">{col.label}</label>
                                            <input 
                                                type="number" 
                                                placeholder={col.label} 
                                                value={period.custom?.[col.id] ?? ''} 
                                                onChange={(e) => {
                                                    const updatedCustom = { ...(period.custom || {}), [col.id]: e.target.value === '' ? '' : Number(e.target.value) };
                                                    updatePromotionPeriod(type, idx, 'custom', updatedCustom);
                                                }} 
                                                className="w-full bg-white border border-gray-200 rounded-md px-2.5 py-1.5 h-9 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-opacity-50"
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
                
                <div className="mt-auto pt-3 border-t border-gray-100 flex justify-center">
                    <Button 
                        type="button"
                        onClick={() => addPeriod(type)}
                        className={btnClass}
                    >
                        + Add Promotion / Timebound
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
};

export default React.memo(DueDrawnCard);
