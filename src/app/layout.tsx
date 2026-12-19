import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { CapacitorBridge } from "@/components/CapacitorBridge";
import { AdBanner } from "@/components/ads/AdBanner";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CookieConsentBanner } from "@/components/layout/CookieConsentBanner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Smart Toolkit | Employee Corner 2.0 — 7th CPC Payslip, Arrears & Pension Calculators",
    template: "%s | Employee Corner 2.0",
  },
  description:
    "Free, instant calculators for government employees. Generate PDF payslips, arrears statements, 7th CPC pay matrix lookups, pension/DCRG estimates, medical reimbursement bills, plus SIP, FD, and Loan EMI tools—fast and private in your browser.",
  keywords: [
    "7th CPC payslip calculator",
    "arrears statement",
    "pension calculator",
    "DCRG calculator",
    "pay scale viewer",
    "medical reimbursement form C D",
    "government employee toolkit",
    "SIP FD EMI calculator",
  ],
  ...(process.env.NEXT_PUBLIC_ADSENSE_CLIENT
    ? { other: { "google-adsense-account": process.env.NEXT_PUBLIC_ADSENSE_CLIENT } }
    : {}),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;

  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-gray-50`}
      >
        {adsenseClient && (
          <Script
            id="google-adsense"
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}`}
            crossOrigin="anonymous"
            strategy="afterInteractive"
          />
        )}
        <CapacitorBridge />
        <AppSidebar>
            <div>
              {children}
              <AdBanner />
              <SiteFooter />
            </div>
        </AppSidebar>
        <CookieConsentBanner />
      </body>
    </html>
  );
}
