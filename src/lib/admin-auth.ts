import crypto from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "ec_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export function isAdminAuthConfigured(): boolean {
    return Boolean(process.env.ADMIN_PASSWORD?.trim());
}

function getAdminCredentials() {
    return {
        username: process.env.ADMIN_USERNAME?.trim() || "admin",
        password: process.env.ADMIN_PASSWORD?.trim() || "",
    };
}

function getSessionSecret(): string {
    const explicit = process.env.ADMIN_SESSION_SECRET?.trim();
    if (explicit) return explicit;
    const pwd = process.env.ADMIN_PASSWORD?.trim() || "unconfigured";
    return crypto.createHash("sha256").update(`ec-admin-salt::${pwd}`).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a, "utf8");
    const bufB = Buffer.from(b, "utf8");
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyAdminCredentials(username: string, password: string): boolean {
    const creds = getAdminCredentials();
    if (!creds.password) return false;
    return safeEqual(username.trim(), creds.username) && safeEqual(password, creds.password);
}

export function createAdminSessionToken(username: string): string {
    const payload = Buffer.from(
        JSON.stringify({
            u: username,
            exp: Date.now() + SESSION_TTL_MS,
        }),
        "utf8"
    ).toString("base64url");

    const sig = crypto
        .createHmac("sha256", getSessionSecret())
        .update(payload)
        .digest("base64url");

    return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined): { valid: boolean; username?: string } {
    if (!token || !isAdminAuthConfigured()) return { valid: false };
    const dotIdx = token.indexOf(".");
    if (dotIdx <= 0) return { valid: false };

    const payload = token.slice(0, dotIdx);
    const sig = token.slice(dotIdx + 1);
    const expectedSig = crypto
        .createHmac("sha256", getSessionSecret())
        .update(payload)
        .digest("base64url");

    if (!safeEqual(sig, expectedSig)) return { valid: false };

    try {
        const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
            u?: string;
            exp?: number;
        };
        if (!decoded.exp || Date.now() > decoded.exp) {
            return { valid: false };
        }
        return { valid: true, username: decoded.u || "admin" };
    } catch {
        return { valid: false };
    }
}

export async function getAdminSession(): Promise<{ authenticated: boolean; username?: string }> {
    const store = await cookies();
    const token = store.get(ADMIN_COOKIE_NAME)?.value;
    const res = verifyAdminSessionToken(token);
    return { authenticated: res.valid, username: res.username };
}
