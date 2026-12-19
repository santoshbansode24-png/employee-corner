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
    default: "Employee Corner – 7th CPC Payslip, Arrears, Pension & Medical Bill Calculator",
    template: "%s | Employee Corner",
  },
  description:
    "Free Maharashtra Government Employee Corner toolkit for 7th CPC Payslip PDF, Arrears Statement, Pension & Commutation, Medical Reimbursement Form C/D, Pay Scale Matrix, and Rule Finder. 100% Free & private — calculations run in your browser.",
  keywords: [
    "Maharashtra government payslip calculator PDF",
    "7th pay arrears statement calculator",
    "7th CPC pay matrix Maharashtra",
    "pension commutation gratuity calculator",
    "medical reimbursement Form C D calculator",
    "Maharashtra civil services rules finder",
    "Employee Corner",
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
