import env from "./env.js";

/**
 * Which browser origins may call the API.
 *
 * CORS_ORIGINS is a comma separated list. An entry is either an exact origin
 * ("https://street-style-india.vercel.app") or a pattern with "*" standing for
 * one DNS label chunk ("https://street-style-india-*.vercel.app"), which is how
 * Vercel preview deploys are allowed without listing every build hash.
 *
 * "*" deliberately matches [a-z0-9-] only: it never crosses a dot, so a pattern
 * can widen one label of a host and nothing else. A bare "*" is ignored - this
 * API sends cookies, so it must never answer to every origin.
 */
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalise = (value) => value.trim().replace(/\/+$/, "").toLowerCase();

const compile = (entry) => {
    const clean = normalise(entry);
    if (!clean || clean === "*") return null;
    if (!clean.includes("*")) return { test: (origin) => origin === clean };
    const source = clean.split("*").map(escapeRegex).join("[a-z0-9-]+");
    const regex = new RegExp(`^${source}$`);
    return { test: (origin) => regex.test(origin) };
};

const matchers = env.corsOrigins.map(compile).filter(Boolean);

/**
 * True when the request may proceed.
 *
 * A missing Origin header means the call is same-origin (the Vercel rewrite in
 * production) or server to server (the Razorpay webhook), so it is allowed;
 * those paths are protected by cookies and signatures, not by CORS.
 */
export const originAllowed = (origin) => {
    if (!origin) return true;
    const value = normalise(origin);
    if (matchers.some((m) => m.test(value))) return true;
    if (!env.isProd && /^http:\/\/localhost:\d+$/.test(value)) return true;
    return false;
};

/** Exposed for the startup log and for tests. */
export const allowedOriginCount = matchers.length;

export default originAllowed;
