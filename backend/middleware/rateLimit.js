import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import env from "../config/env.js";

const skip = () => env.isTest;

const make = (options) =>
    rateLimit({
        standardHeaders: "draft-7",
        legacyHeaders: false,
        skip,
        message: { message: "Too many requests. Please wait a minute and try again." },
        ...options,
    });

/** Everything under /api. */
export const apiLimiter = make({ windowMs: 60 * 1000, limit: 300 });

/** Login / signup / reset: strict, keyed on IP + the email being tried. */
export const authLimiter = make({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    // ipKeyGenerator normalises IPv6 so a /64 range cannot walk around the limit.
    keyGenerator: (req) => `${ipKeyGenerator(req.ip)}:${String(req.body?.email || req.body?.username || "")}`,
    message: { message: "Too many attempts. Please try again in 15 minutes." },
});

/** Stock-admin PIN: brute force protection on a 6-digit secret. */
export const pinLimiter = make({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    message: { message: "Too many PIN attempts. Please try again in 15 minutes." },
});

export const writeLimiter = make({ windowMs: 60 * 1000, limit: 60 });
