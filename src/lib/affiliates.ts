export type AffiliateContext =
    | "salary"
    | "arrears"
    | "pension"
    | "medical"
    | "financial"
    | "home";

export interface AffiliateOffer {
    id: string;
    title: string;
    subtitle: string;
    ctaText: string;
    badge: string;
    url: string;
    contexts: AffiliateContext[];
}

/**
 * Targeted Affiliate Links Configuration.
 *
 * Set any of the NEXT_PUBLIC_AFF_* variables in Railway (or paste your affiliate
 * URLs directly below). Only offers with a non-empty https:// URL are shown.
 */
export const AFFILIATE_OFFERS: AffiliateOffer[] = [
    {
        id: "tax-filing",
        title: "File Your Income Tax Return (ITR) in Minutes",
        subtitle: "Compare Old vs. New Tax Regime, claim 80C/NPS/HRA deductions & e-file Form 16.",
        ctaText: "Check ITR Plans",
        badge: "Tax Saving",
        url: process.env.NEXT_PUBLIC_AFF_TAX_URL || "",
        contexts: ["salary", "arrears", "home"],
    },
    {
        id: "sip-nps",
        title: "Start Direct Mutual Fund SIP & 80CCD NPS",
        subtitle: "Zero-commission mutual funds & retirement wealth building for salaried employees.",
        ctaText: "Explore SIPs",
        badge: "Wealth",
        url: process.env.NEXT_PUBLIC_AFF_SIP_URL || "",
        contexts: ["salary", "arrears", "financial"],
    },
    {
        id: "high-fd",
        title: "Compare High-Interest Fixed Deposits & Bonds",
        subtitle: "Lock in higher FD returns for your arrears lump-sum or retirement corpus.",
        ctaText: "View FD Rates",
        badge: "Fixed Return",
        url: process.env.NEXT_PUBLIC_AFF_FD_URL || "",
        contexts: ["arrears", "pension", "financial"],
    },
    {
        id: "health-topup",
        title: "Family & Senior Citizen Health Top-Up Cover",
        subtitle: "Extra cashless hospital cover beyond government medical reimbursement limits.",
        ctaText: "Compare Plans",
        badge: "Health Cover",
        url: process.env.NEXT_PUBLIC_AFF_HEALTH_URL || "",
        contexts: ["medical", "pension"],
    },
    {
        id: "govt-loan",
        title: "Low-Interest Home & Personal Loans for Govt Staff",
        subtitle: "Special interest rates & zero/low processing fees for permanent employees.",
        ctaText: "Check Eligibility",
        badge: "Loans",
        url: process.env.NEXT_PUBLIC_AFF_LOAN_URL || "",
        contexts: ["financial", "salary"],
    },
    {
        id: "mcsr-books",
        title: "Maharashtra Civil Services (MCSR) & 7th CPC Books",
        subtitle: "Official reference rulebooks for Leave, Pension, TA, and Departmental Exams.",
        ctaText: "View on Amazon",
        badge: "Rulebooks",
        url: process.env.NEXT_PUBLIC_AFF_BOOKS_URL || "",
        contexts: ["home", "pension", "arrears"],
    },
];

export function getOffersForContext(context: AffiliateContext): AffiliateOffer[] {
    return AFFILIATE_OFFERS.filter(
        (offer) =>
            offer.contexts.includes(context) &&
            typeof offer.url === "string" &&
            offer.url.trim().startsWith("https://")
    );
}
