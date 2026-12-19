import React from "react";
import Link from "next/link";
import { Info, ArrowLeft } from "lucide-react";

export const metadata = {
    title: "About Us | Employee Corner 2.0",
    description: "About Employee Corner 2.0 - Smart Government Salary, Arrears, Pension & Medical Toolkit.",
};

export default function AboutPage() {
    return (
        <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8 font-sans">
            <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-10 space-y-6">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                            <Info size={22} />
                        </div>
                        <div>
                            <h1 className="text-2xl font-extrabold text-slate-800">About Employee Corner 2.0</h1>
                            <p className="text-xs text-slate-500">Maharashtra Government Employees &amp; Pensioners Utility Suite</p>
                        </div>
                    </div>
                    <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline">
                        <ArrowLeft size={16} /> Back to Home
                    </Link>
                </div>

                <div className="space-y-5 text-sm sm:text-base text-slate-700 leading-relaxed">
                    <p>
                        <strong>Employee Corner 2.0</strong> is a fast, modern, all-in-one digital utility suite designed
                        for government employees, DDO assistants, and pensioners to perform day-to-day payroll and
                        financial calculations effortlessly.
                    </p>

                    <section className="space-y-2">
                        <h2 className="text-lg font-bold text-slate-900">What We Offer</h2>
                        <ul className="list-disc pl-6 space-y-1.5">
                            <li><strong>Payslip Calculator</strong> — Instant salary slip calculation with DA, HRA, TA, NPS/GPF, and PDF export.</li>
                            <li><strong>Arrears Statement Calculator</strong> — 6th &amp; 7th Pay Commission Due vs. Drawn statements with Promotion/Timebound overrides, Increment Pause, and A3 PDF export.</li>
                            <li><strong>Pension &amp; Retirement Calculator</strong> — Monthly pension, CVP commutation, DCRG gratuity, Family Pension, and Leave Encashment PDF.</li>
                            <li><strong>Medical Reimbursement</strong> — Form C &amp; D claim preparation with PDF and DOCX export.</li>
                            <li><strong>Pay Scale Viewer &amp; Financial Calculators</strong> — 7th CPC Pay Matrix, SIP, Fixed Deposit, and Loan EMI tools.</li>
                        </ul>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-lg font-bold text-slate-900">Privacy-First Design</h2>
                        <p>
                            Calculations run directly in your browser without storing personal salary records on external
                            databases. Learn more in our{" "}
                            <Link href="/privacy-policy" className="text-blue-600 underline font-semibold">
                                Privacy Policy
                            </Link>
                            .
                        </p>
                    </section>
                </div>
            </div>
        </div>
    );
}
