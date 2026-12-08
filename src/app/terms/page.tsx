import React from "react";
import Link from "next/link";
import { FileCheck2, ArrowLeft } from "lucide-react";

export const metadata = {
    title: "Terms & Conditions | Employee Corner 2.0",
    description: "Terms and Conditions for using Employee Corner 2.0 calculators and tools.",
};

export default function TermsPage() {
    return (
        <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8 font-sans">
            <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-10 space-y-6">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                            <FileCheck2 size={22} />
                        </div>
                        <div>
                            <h1 className="text-2xl font-extrabold text-slate-800">Terms &amp; Conditions</h1>
                            <p className="text-xs text-slate-500">Last Updated: December 2026 • Employee Corner 2.0</p>
                        </div>
                    </div>
                    <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline">
                        <ArrowLeft size={16} /> Back to Home
                    </Link>
                </div>

                <div className="space-y-5 text-sm sm:text-base text-slate-700 leading-relaxed">
                    <p>
                        By accessing or using <strong>Employee Corner 2.0</strong> (website or Android APK), you agree to be
                        bound by these Terms &amp; Conditions. If you do not agree with any part of these terms, please do
                        not use the service.
                    </p>

                    <section className="space-y-2">
                        <h2 className="text-lg font-bold text-slate-900">1. Informational &amp; Estimation Purpose</h2>
                        <p>
                            All calculators (Payslip, 6th/7th CPC Arrears, Pension/DCRG, Pay Scale, Medical Bill, SIP, FD, and
                            Loan EMI) and GR search results are provided strictly for estimation, reference, and convenience.
                            While we strive to keep formulas aligned with official Government Resolutions (GRs), users must
                            verify final figures with their Drawing &amp; Disbursing Officer (DDO), Treasury, or official
                            Sevaarth records.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-lg font-bold text-slate-900">2. Limitation of Liability</h2>
                        <p>
                            Employee Corner 2.0 and its developer shall not be held liable for any financial loss, billing
                            discrepancy, audit objection, or administrative decision resulting from the use of calculations
                            or documents generated on this platform.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-lg font-bold text-slate-900">3. Acceptable Use</h2>
                        <p>
                            You agree not to misuse, scrape, disrupt, or attempt unauthorized access to the website, APIs, or
                            mobile application.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-lg font-bold text-slate-900">4. Changes to Terms</h2>
                        <p>
                            We reserve the right to update these Terms &amp; Conditions at any time without prior notice.
                            Continued use of the platform constitutes acceptance of the updated terms.
                        </p>
                    </section>
                </div>
            </div>
        </div>
    );
}
