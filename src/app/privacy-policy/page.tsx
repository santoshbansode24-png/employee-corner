import React from "react";
import Link from "next/link";
import { ShieldCheck, ArrowLeft } from "lucide-react";

export const metadata = {
    title: "Privacy Policy | Employee Corner 2.0",
    description: "Privacy Policy for Employee Corner 2.0 website and Android application.",
};

export default function PrivacyPolicyPage() {
    return (
        <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8 font-sans">
            <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-10 space-y-6">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                            <ShieldCheck size={22} />
                        </div>
                        <div>
                            <h1 className="text-2xl font-extrabold text-slate-800">Privacy Policy</h1>
                            <p className="text-xs text-slate-500">Last Updated: December 2026 • Employee Corner 2.0</p>
                        </div>
                    </div>
                    <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline">
                        <ArrowLeft size={16} /> Back to Home
                    </Link>
                </div>

                <div className="space-y-5 text-sm sm:text-base text-slate-700 leading-relaxed">
                    <p>
                        Welcome to <strong>Employee Corner 2.0</strong> (accessible at{" "}
                        <a href="https://employeecorner.veeruapp.in" className="text-blue-600 underline">
                            https://employeecorner.veeruapp.in
                        </a>{" "}
                        and our Android mobile application). Your privacy is extremely important to us. This Privacy Policy
                        explains how information is handled when you use our calculators and services.
                    </p>

                    <section className="space-y-2">
                        <h2 className="text-lg font-bold text-slate-900">1. Local Processing &amp; Data Collection</h2>
                        <p>
                            <strong>Local Processing:</strong> All salary, pension, medical bill, and financial
                            calculations—including PDF generation—are processed{" "}
                            <strong>locally in your browser</strong>. We do not store, save, or transmit your personal
                            or financial inputs to our servers.
                        </p>
                        <p>
                            <strong>Data Collection:</strong> We do not require account registration or collect
                            personally identifiable information (PII). Basic, anonymized usage or technical data may be
                            collected by our hosting provider for performance and security.
                        </p>
                        <p>
                            <strong>Third-Party Links &amp; Changes:</strong> We may update this policy periodically.
                            Continued use of the site implies acceptance of the latest version.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-lg font-bold text-slate-900">2. Google AdSense &amp; Cookies (Website)</h2>
                        <p>
                            We use <strong>Google AdSense</strong> to display advertisements on our website. Third-party
                            vendors, including Google, use cookies (such as the DoubleClick cookie) to serve ads based on a
                            user&apos;s prior visits to this website or other websites on the internet.
                        </p>
                        <ul className="list-disc pl-6 space-y-1">
                            <li>
                                Google&apos;s use of advertising cookies enables it and its partners to serve ads to you based
                                on your visit to this site and/or other sites on the Internet.
                            </li>
                            <li>
                                You may opt out of personalized advertising by visiting{" "}
                                <a
                                    href="https://adssettings.google.com"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 underline"
                                >
                                    Google Ads Settings
                                </a>{" "}
                                or{" "}
                                <a
                                    href="https://www.aboutads.info/choices/"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 underline"
                                >
                                    www.aboutads.info
                                </a>
                                .
                            </li>
                        </ul>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-lg font-bold text-slate-900">3. Google AdMob (Android App)</h2>
                        <p>
                            Our Android application uses <strong>Google AdMob</strong> to display banner advertisements. AdMob
                            may collect device identifiers (such as Android Advertising ID), IP address, and usage/diagnostic
                            data in accordance with{" "}
                            <a
                                href="https://policies.google.com/privacy"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 underline"
                            >
                                Google&apos;s Privacy Policy
                            </a>
                            . You can reset or limit ad tracking anytime in your Android device&apos;s Google Privacy settings.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-lg font-bold text-slate-900">4. Children&apos;s Privacy</h2>
                        <p>
                            Employee Corner 2.0 is a financial and administrative utility intended for adult employees and
                            pensioners. We do not knowingly collect any personally identifiable information from children under
                            the age of 13.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-lg font-bold text-slate-900">5. Your Rights &amp; Consent</h2>
                        <p>
                            You may clear your browser&apos;s local storage/cookies at any time, disable cookies in your browser
                            settings, or opt out of personalized Google advertising. Since we do not maintain user accounts
                            or personal databases, no personal calculation records are stored on our servers.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-lg font-bold text-slate-900">6. Changes to This Policy</h2>
                        <p>
                            We may update this Privacy Policy periodically to reflect regulatory or service updates. Any
                            changes will be posted on this page with an updated revision date.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-lg font-bold text-slate-900">7. Contact Us</h2>
                        <p>
                            If you have any questions about this Privacy Policy, please visit our{" "}
                            <Link href="/contact" className="text-blue-600 underline font-semibold">
                                Contact Us
                            </Link>{" "}
                            page.
                        </p>
                    </section>
                </div>
            </div>
        </div>
    );
}
