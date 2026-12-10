import crypto from "crypto";
import jwt from "jsonwebtoken";
import env from "../config/env.js";

export const ACCESS_COOKIE = "ssi_at";
export const REFRESH_COOKIE = "ssi_rt";
export const STOCK_COOKIE = "ssi_sat";

const refreshMs = env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000;

const baseCookie = () => ({
    httpOnly: true,
    secure: env.isProd,
    // Lax works because the browser always talks to the same origin:
    // in production Vercel rewrites /api/* to the Render backend.
    sameSite: "lax",
    path: "/",
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
});

export const signAccessToken = (user) =>
    jwt.sign({ sub: String(user._id), role: user.role, kind: "access" }, env.JWT_SECRET, {
        expiresIn: env.ACCESS_TOKEN_TTL,
    });

export const signRefreshToken = (user) =>
    jwt.sign(
        { sub: String(user._id), tv: user.tokenVersion ?? 0, kind: "refresh" },
        env.JWT_REFRESH_SECRET,
        { expiresIn: `${env.REFRESH_TOKEN_TTL_DAYS}d` }
    );

export const signStockAdminToken = (stockAdmin) =>
    jwt.sign({ sub: String(stockAdmin._id), kind: "stockAdmin" }, env.JWT_SECRET, {
        expiresIn: env.STOCK_ADMIN_TOKEN_TTL,
    });

export const verifyAccessToken = (token) => {
    const payload = jwt.verify(token, env.JWT_SECRET);
    if (payload.kind !== "access") throw new Error("Wrong token kind");
    return payload;
};

export const verifyRefreshToken = (token) => {
    const payload = jwt.verify(token, env.JWT_REFRESH_SECRET);
    if (payload.kind !== "refresh") throw new Error("Wrong token kind");
    return payload;
};

export const verifyStockAdminToken = (token) => {
    const payload = jwt.verify(token, env.JWT_SECRET);
    if (payload.kind !== "stockAdmin") throw new Error("Wrong token kind");
    return payload;
};

export const setAuthCookies = (res, user) => {
    res.cookie(ACCESS_COOKIE, signAccessToken(user), { ...baseCookie(), maxAge: 30 * 60 * 1000 });
    res.cookie(REFRESH_COOKIE, signRefreshToken(user), { ...baseCookie(), maxAge: refreshMs });
};

export const clearAuthCookies = (res) => {
    res.clearCookie(ACCESS_COOKIE, baseCookie());
    res.clearCookie(REFRESH_COOKIE, baseCookie());
};

export const setStockAdminCookie = (res, stockAdmin) => {
    res.cookie(STOCK_COOKIE, signStockAdminToken(stockAdmin), {
        ...baseCookie(),
        maxAge: 8 * 60 * 60 * 1000,
    });
};

export const clearStockAdminCookie = (res) => res.clearCookie(STOCK_COOKIE, baseCookie());

/** Opaque token for password reset: raw goes in the email, hash goes in the DB. */
export const createResetToken = () => {
    const raw = crypto.randomBytes(32).toString("hex");
    const hash = crypto.createHash("sha256").update(raw).digest("hex");
    return { raw, hash };
};

export const hashResetToken = (raw) => crypto.createHash("sha256").update(raw).digest("hex");
