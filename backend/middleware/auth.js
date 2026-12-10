import User from "../models/User.js";
import StockAdmin from "../models/StockAdmin.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
    ACCESS_COOKIE,
    STOCK_COOKIE,
    verifyAccessToken,
    verifyStockAdminToken,
} from "../utils/tokens.js";

const readToken = (req, cookieName) => {
    if (req.cookies?.[cookieName]) return req.cookies[cookieName];
    // Bearer kept only as a fallback for scripts/tests; browsers use the cookie.
    const header = req.headers.authorization;
    if (header?.startsWith("Bearer ")) return header.slice(7);
    return null;
};

/** Requires a signed-in, non-blocked user. */
export const protect = asyncHandler(async (req, res, next) => {
    const token = readToken(req, ACCESS_COOKIE);
    if (!token) throw ApiError.unauthorized("Please sign in to continue");

    let payload;
    try {
        payload = verifyAccessToken(token);
    } catch {
        throw ApiError.unauthorized("Your session expired. Please sign in again.");
    }

    const user = await User.findById(payload.sub).select("-password -resetTokenHash -resetTokenExpires");
    if (!user) throw ApiError.unauthorized("Account no longer exists");
    if (user.isBlocked) throw ApiError.forbidden("This account has been blocked");

    req.user = user;
    next();
});

/** Attaches req.user when a valid token is present, but never rejects. */
export const optionalAuth = asyncHandler(async (req, res, next) => {
    const token = readToken(req, ACCESS_COOKIE);
    if (!token) return next();
    try {
        const payload = verifyAccessToken(token);
        const user = await User.findById(payload.sub).select("-password");
        if (user && !user.isBlocked) req.user = user;
    } catch {
        /* ignore: treated as guest */
    }
    next();
});

export const requireAdmin = (req, res, next) => {
    if (!req.user) return next(ApiError.unauthorized("Please sign in to continue"));
    if (req.user.role !== "admin") return next(ApiError.forbidden("Admin access only"));
    next();
};

export const protectStockAdmin = asyncHandler(async (req, res, next) => {
    const token = readToken(req, STOCK_COOKIE);
    if (!token) throw ApiError.unauthorized("Please sign in to the stock panel");

    let payload;
    try {
        payload = verifyStockAdminToken(token);
    } catch {
        throw ApiError.unauthorized("Your stock-panel session expired");
    }

    const stockAdmin = await StockAdmin.findById(payload.sub).select("-pin");
    if (!stockAdmin || !stockAdmin.isActive) {
        throw ApiError.unauthorized("Stock admin not found or inactive");
    }

    req.stockAdmin = stockAdmin;
    next();
});
