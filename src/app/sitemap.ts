import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
    const baseUrl = "https://employeecorner.veeruapp.in";
    const routes = [
        "",
        "/payslip",
        "/arrears",
        "/payscale",
        "/pension",
        "/medical",
        "/gr-finder",
        "/financial/sip",
        "/financial/fd",
        "/financial/loan",
        "/about",
        "/contact",
        "/privacy-policy",
        "/disclaimer",
        "/terms",
    ];

    return routes.map((route) => ({
        url: `${baseUrl}${route}`,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: route === "" ? 1.0 : 0.8,
    }));
}
