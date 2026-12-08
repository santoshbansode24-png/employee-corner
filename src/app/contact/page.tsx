import React from "react";
import Link from "next/link";
import { Mail, ArrowLeft, Globe } from "lucide-react";

export const metadata = {
    title: "Contact Us | Employee Corner 2.0",
    description: "Contact Employee Corner 2.0 support for feedback, bug reports, or policy inquiries.",
};

export default function ContactPage() {
    return (
        <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8 font-sans">
            <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-10 space-y-6">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                            <Mail size={22} />
                        </div>
                        <div>
                            <h1 className="text-2xl font-extrabold text-slate-800">Contact Us</h1>
                            <p className="text-xs text-slate-500">Support, Feedback &amp; Policy Inquiries</p>
                        </div>
                    </div>
                    <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline">
                        <ArrowLeft size={16} /> Back to Home
                    </Link>
                </div>

                <div className="space-y-5 text-sm sm:text-base text-slate-700 leading-relaxed">
                    <p>
                        We welcome your feedback, feature suggestions, bug reports, and policy questions regarding{" "}
                        <strong>Employee Corner 2.0</strong>.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                            <div className="flex items-center gap-2 font-bold text-slate-800">
                                <Mail size={18} className="text-blue-600" />
                                Email Support
                            </div>
                            <p className="text-sm text-slate-600">
                                For general inquiries, AdSense/AdMob policy questions, or corrections:
                            </p>
                            <a
                                href="mailto:santoshbansode24@gmail.com"
                                className="text-sm font-bold text-blue-600 hover:underline block"
                            >
                                santoshbansode24@gmail.com
                            </a>
                        </div>

                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                            <div className="flex items-center gap-2 font-bold text-slate-800">
                                <Globe size={18} className="text-emerald-600" />
                                Official Website
                            </div>
                            <p className="text-sm text-slate-600">
                                Access the latest version online anytime:
                            </p>
                            <a
                                href="https://employeecorner.veeruapp.in"
                                className="text-sm font-bold text-emerald-700 hover:underline block"
                            >
                                https://employeecorner.veeruapp.in
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
