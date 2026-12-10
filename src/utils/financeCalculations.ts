interface SIPFormData {
    monthlyInvestment: string | number;
    expectedReturn: string | number;
    timePeriod: string | number;
    stepUpPercentage: string | number;
}

export interface SIPResultData {
    month?: number;
    year: number;
    investment?: number;
    totalInvested: number;
    currentValue: number;
    returns: number;
}

export interface SIPResult {
    totalInvested: number;
    finalValue: number;
    totalReturns: number;
    monthlyData: SIPResultData[];
    yearlyData: SIPResultData[];
}

export const calculateSIPLogic = (formData: SIPFormData): SIPResult => {
    const P = parseFloat(formData.monthlyInvestment as string) || 0;
    const r = (parseFloat(formData.expectedReturn as string) || 0) / 100 / 12; // Monthly rate
    const n = (parseFloat(formData.timePeriod as string) || 0) * 12; // Total months
    const stepUp = parseFloat(formData.stepUpPercentage as string) || 0;

    const monthlyData: SIPResultData[] = [];
    const yearlyData: SIPResultData[] = [];
    let totalInvested = 0;
    let currentMonthlyInvestment = P;
    let currentValue = 0;

    for (let month = 1; month <= n; month++) {
        // Apply step-up annually
        if (month > 1 && (month - 1) % 12 === 0 && stepUp > 0) {
            currentMonthlyInvestment = currentMonthlyInvestment * (1 + stepUp / 100);
        }

        totalInvested += currentMonthlyInvestment;
        currentValue = (currentValue + currentMonthlyInvestment) * (1 + r);

        monthlyData.push({
            month,
            year: Math.ceil(month / 12),
            investment: currentMonthlyInvestment,
            totalInvested,
            currentValue,
            returns: currentValue - totalInvested
        });

        // Aggregate yearly data
        if (month % 12 === 0 || month === n) {
            const year = Math.ceil(month / 12);
            yearlyData.push({
                year,
                totalInvested,
                currentValue,
                returns: currentValue - totalInvested
            });
        }
    }

    const finalValue = currentValue;
    const totalReturns = finalValue - totalInvested;

    return {
        totalInvested,
        finalValue,
        totalReturns,
        monthlyData,
        yearlyData
    };
};

export interface FDFormData {
    principal: string | number;
    interestRate: string | number;
    tenure: string | number;
    compounding: 'annually' | 'semi-annually' | 'quarterly' | 'monthly';
}

export interface FDResult {
    principal: number;
    maturityAmount: number;
    interestEarned: number;
    tenure: number;
    interestRate: number;
    compounding: string;
}

export const calculateFDLogic = (formData: FDFormData): FDResult => {
    const P = parseFloat(formData.principal as string) || 0;
    const r = (parseFloat(formData.interestRate as string) || 0) / 100;
    const t = parseFloat(formData.tenure as string) || 0;

    const compoundingFrequency: Record<string, number> = {
        'annually': 1,
        'semi-annually': 2,
        'quarterly': 4,
        'monthly': 12
    }

    const k = compoundingFrequency[formData.compounding] || 4;

    const maturityAmount = P * Math.pow((1 + r / k), k * t);
    const interestEarned = maturityAmount - P;

    return {
        principal: P,
        maturityAmount,
        interestEarned,
        tenure: t,
        interestRate: parseFloat(formData.interestRate as string) || 0,
        compounding: formData.compounding
    };
};

export interface LoanPrepayment {
    id: string;
    date: string; // YYYY-MM-DD
    amount: number;
}

export interface AdvancedEMIRow {
    month: number;
    dateLabel: string;
    emi: number;
    principal: number;
    interest: number;
    prepayment: number;
    balance: number;
}

export interface AdvancedEMIResult {
    emi: number;
    loanAmount: number;
    originalMonths: number;
    actualMonths: number;
    monthsSaved: number;
    originalTotalInterest: number;
    totalInterest: number;
    interestSaved: number;
    totalPrepayment: number;
    totalPayment: number;
    originalClosureLabel: string;
    actualClosureLabel: string;
    schedule: AdvancedEMIRow[];
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseYearMonth(dateStr: string): { year: number; month: number } {
    const parts = (dateStr || '').split('-').map(Number);
    if (parts.length >= 2 && parts[0] > 1900 && parts[1] >= 1 && parts[1] <= 12) {
        return { year: parts[0], month: parts[1] };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

function formatOffsetMonth(startYear: number, startMonth: number, offsetMonths: number): string {
    const zeroBased = (startYear * 12 + (startMonth - 1)) + offsetMonths;
    const yr = Math.floor(zeroBased / 12);
    const mo = ((zeroBased % 12) + 12) % 12;
    return `${MONTH_NAMES[mo]} ${yr}`;
}

export const calculateAdvancedEMILogic = (
    P: number,
    r_annual: number,
    tenureYears: number,
    tenureMonths: number,
    startDateStr: string,
    prepayments: LoanPrepayment[] = []
): AdvancedEMIResult => {
    const n = Math.max(1, Math.round(tenureYears * 12 + tenureMonths));
    const r = r_annual / 100 / 12;
    const { year: startYear, month: startMonth } = parseYearMonth(startDateStr);

    const emi =
        P <= 0
            ? 0
            : r === 0
                ? P / n
                : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);

    const originalTotalPayment = emi * n;
    const originalTotalInterest = Math.max(0, originalTotalPayment - P);
    const originalClosureLabel = formatOffsetMonth(startYear, startMonth, n - 1);

    // Group prepayments by 1-based installment month index
    const prepMap = new Map<number, number>();
    for (const prep of prepayments) {
        const amt = Number(prep.amount) || 0;
        if (amt <= 0 || !prep.date) continue;
        const { year: py, month: pm } = parseYearMonth(prep.date);
        const monthIdx = Math.max(1, (py - startYear) * 12 + (pm - startMonth) + 1);
        prepMap.set(monthIdx, (prepMap.get(monthIdx) || 0) + amt);
    }

    let balance = Math.max(0, P);
    let totalInterest = 0;
    let totalPrepayment = 0;
    let totalEmiPaid = 0;
    const schedule: AdvancedEMIRow[] = [];

    for (let month = 1; month <= n && balance > 0.01; month++) {
        const interestPayment = balance * r;
        const regularPrincipal = Math.min(balance, Math.max(0, emi - interestPayment));
        const actualEmi = regularPrincipal + interestPayment;
        let nextBalance = Math.max(0, balance - regularPrincipal);

        const scheduledPrep = prepMap.get(month) || 0;
        const actualPrep = Math.min(nextBalance, scheduledPrep);
        nextBalance = Math.max(0, nextBalance - actualPrep);

        totalInterest += interestPayment;
        totalPrepayment += actualPrep;
        totalEmiPaid += actualEmi;

        schedule.push({
            month,
            dateLabel: formatOffsetMonth(startYear, startMonth, month - 1),
            emi: actualEmi,
            principal: regularPrincipal,
            interest: interestPayment,
            prepayment: actualPrep,
            balance: nextBalance,
        });

        balance = nextBalance;
    }

    const actualMonths = schedule.length;
    const actualClosureLabel =
        actualMonths > 0 ? schedule[actualMonths - 1].dateLabel : originalClosureLabel;

    return {
        emi,
        loanAmount: P,
        originalMonths: n,
        actualMonths,
        monthsSaved: Math.max(0, n - actualMonths),
        originalTotalInterest,
        totalInterest,
        interestSaved: Math.max(0, originalTotalInterest - totalInterest),
        totalPrepayment,
        totalPayment: totalEmiPaid + totalPrepayment,
        originalClosureLabel,
        actualClosureLabel,
        schedule,
    };
};

export interface EMIRow {
    month: number;
    emi: number;
    principal: number;
    interest: number;
    balance: number;
}

export interface EMIResult {
    emi: number;
    totalPayment: number;
    totalInterest: number;
    loanAmount: number;
    schedule: EMIRow[];
}

export const calculateEMILogic = (P: number, r_annual: number, t_years: number): EMIResult => {
    const r = r_annual / 100 / 12; // Monthly interest rate
    const n = t_years * 12; // Total months

    const emi = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) || 0;
    const totalPayment = emi * n;
    const totalInterest = totalPayment - P;

    let balance = P;
    const schedule: EMIRow[] = [];

    for (let month = 1; month <= n; month++) {
        const interestPayment = balance * r;
        const principalPayment = emi - interestPayment;
        balance -= principalPayment;

        schedule.push({
            month,
            emi,
            principal: principalPayment,
            interest: interestPayment,
            balance: Math.max(balance, 0)
        });
    }

    return { emi, totalPayment, totalInterest, loanAmount: P, schedule };
};

export interface EligibilityResult {
    monthlyIncome: number;
    existingEMI: number;
    maxEMI: number;
    eligibleLoan: number;
    interestRate: number;
    tenure: number;
}

export const calculateLoanEligibility = (monthlyIncome: number, existingEMI: number, r_annual: number, t_years: number): EligibilityResult => {
    const r = r_annual / 100 / 12;
    const n = t_years * 12;

    const maxEMI = monthlyIncome * 0.6 - existingEMI;
    const maxLoanAllowed = maxEMI * ((Math.pow(1 + r, n) - 1) / (r * Math.pow(1 + r, n))) || 0;

    return {
        monthlyIncome,
        existingEMI,
        maxEMI,
        eligibleLoan: Math.max(maxLoanAllowed, 0),
        interestRate: r_annual,
        tenure: t_years
    };
};
