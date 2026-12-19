import React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft } from "lucide-react";

export const metadata = {
    title: "Disclaimer | Employee Corner 2.0",
    description: "Official non-government affiliation and calculation accuracy disclaimer for Employee Corner 2.0.",
};

export default function DisclaimerPage() {
    return (
        <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8 font-sans">
            <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-10 space-y-6">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                            <AlertTriangle size={22} />
                        </div>
                        <div>
                            <h1 className="text-2xl font-extrabold text-slate-800">Disclaimer</h1>
                            <p className="text-xs text-slate-500">Important Notice • Employee Corner 2.0</p>
                        </div>
                    </div>
                    <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline">
                        <ArrowLeft size={16} /> Back to Home
                    </Link>
                </div>

                <div className="space-y-5 text-sm sm:text-base text-slate-700 leading-relaxed">
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 font-medium">
                        <strong>Disclaimer:</strong> Smart Toolkit (employeecorner.veeruapp.in) provides free online
                        calculators and PDF tools for informational and estimation purposes only. It is an independent
                        utility and is{" "}
                        <strong>NOT</strong> affiliated with, endorsed by, or an official portal of any government
                        department or agency. While we strive for accuracy, please verify all pay, arrears, pension,
                        medical bill, and financial calculations with your official DDO, payroll office, or financial
                        advisor before submission.
                    </div>

                    <section className="space-y-2">
                        <h2 className="text-lg font-bold text-slate-900">1. Calculation Accuracy</h2>
                        <p>
                            Although our 6th &amp; 7th Pay Commission formulas, DA/HRA tables, Pension/DCRG rules, and
                            Medical Reimbursement templates are carefully modeled after standard Maharashtra Civil Services
                            (MCS) rules, government orders and DA rates are updated periodically. Always cross-verify
                            computed amounts against official Government Resolutions (GRs) and your office DDO/Treasury
                            records before submitting official bills.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-lg font-bold text-slate-900">2. External Links &amp; Advertisements</h2>
                        <p>
                            This website and Android app may display third-party advertisements (via Google AdSense / AdMob)
                            and links to external official portals (such as maharashtra.gov.in or mahakosh.gov.in). We do not
                            control or guarantee the content or privacy practices of external websites.
                        </p>
                    </section>
                </div>
            </div>
        </div>
    );
}
