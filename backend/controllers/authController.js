import crypto from "crypto";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import env from "../config/env.js";
import {
    REFRESH_COOKIE,
    clearAuthCookies,
    createResetToken,
    hashResetToken,
    setAuthCookies,
    verifyRefreshToken,
} from "../utils/tokens.js";

const publicUser = (user) => ({
    _id: user._id,
    customerId: user.customerId,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    addresses: user.addresses || [],
    wishlist: user.wishlist || [],
    createdAt: user.createdAt,
});

const nextCustomerId = async () => {
    const last = await User.findOne({ customerId: { $ne: null } })
        .sort({ customerId: -1 })
        .select("customerId")
        .lean();
    return (last?.customerId || 1000) + 1;
};

// @desc   Create an account
// @route  POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
    const { name, email, password, phone } = req.body;

    if (await User.exists({ email })) {
        throw ApiError.conflict("An account with this email already exists. Please sign in.");
    }

    const user = await User.create({
        customerId: await nextCustomerId(),
        name,
        email,
        password,
        phone,
        lastLoginAt: new Date(),
    });

    setAuthCookies(res, user);
    res.status(201).json({ user: publicUser(user) });
});

// @desc   Sign in
// @route  POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");
    // Same message either way: never reveal whether the email exists.
    if (!user || !(await user.matchPassword(password))) {
        throw ApiError.unauthorized("Email or password is incorrect");
    }
    if (user.isBlocked) throw ApiError.forbidden("This account has been blocked. Contact support.");

    user.lastLoginAt = new Date();
    await user.save({ validateModifiedOnly: true });

    setAuthCookies(res, user);
    res.json({ user: publicUser(user) });
});

// @desc   Swap a refresh cookie for a fresh access cookie
// @route  POST /api/auth/refresh
export const refresh = asyncHandler(async (req, res) => {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (!token) throw ApiError.unauthorized("Session expired");

    let payload;
    try {
        payload = verifyRefreshToken(token);
    } catch {
        clearAuthCookies(res);
        throw ApiError.unauthorized("Session expired");
    }

    const user = await User.findById(payload.sub);
    if (!user || user.isBlocked || (user.tokenVersion ?? 0) !== (payload.tv ?? 0)) {
        clearAuthCookies(res);
        throw ApiError.unauthorized("Session expired");
    }

    setAuthCookies(res, user);
    res.json({ user: publicUser(user) });
});

// @desc   Sign out
// @route  POST /api/auth/logout
export const logout = asyncHandler(async (req, res) => {
    clearAuthCookies(res);
    res.json({ message: "Signed out" });
});

// @desc   Who am I
// @route  GET /api/auth/me
export const me = asyncHandler(async (req, res) => {
    res.json({ user: publicUser(req.user) });
});

// @desc   Start a password reset
// @route  POST /api/auth/forgot-password
export const forgotPassword = asyncHandler(async (req, res) => {
    const { email } = req.body;
    const user = await User.findOne({ email });

    // Always the same response, so this cannot be used to enumerate accounts.
    const response = {
        message: "If that email is registered, a reset link is on its way.",
    };

    if (!user) return res.json(response);

    const { raw, hash } = createResetToken();
    user.resetTokenHash = hash;
    user.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save({ validateModifiedOnly: true });

    const link = `${env.corsOrigins[0] || ""}/reset-password?token=${raw}&email=${encodeURIComponent(email)}`;

    if (env.isProd) {
        // TODO: wire a transactional email provider. Logged (not returned) for now.
        console.log(`[password-reset] ${email} -> ${link}`);
        return res.json(response);
    }

    // Outside production the link is returned so the flow is testable without email.
    return res.json({ ...response, devResetLink: link, devResetToken: raw });
});

// @desc   Finish a password reset
// @route  POST /api/auth/reset-password
export const resetPassword = asyncHandler(async (req, res) => {
    const { token, email, password } = req.body;

    const user = await User.findOne({ email }).select("+resetTokenHash +resetTokenExpires");
    const hash = hashResetToken(token);

    const valid =
        user &&
        user.resetTokenHash &&
        user.resetTokenExpires > new Date() &&
        crypto.timingSafeEqual(Buffer.from(user.resetTokenHash), Buffer.from(hash));

    if (!valid) throw ApiError.badRequest("This reset link is invalid or has expired");

    user.password = password;
    user.resetTokenHash = undefined;
    user.resetTokenExpires = undefined;
    user.tokenVersion = (user.tokenVersion || 0) + 1; // kills old sessions
    await user.save();

    clearAuthCookies(res);
    res.json({ message: "Password updated. Please sign in with your new password." });
});

// @desc   Change password while signed in
// @route  POST /api/auth/change-password
export const changePassword = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select("+password");
    if (!(await user.matchPassword(req.body.currentPassword))) {
        throw ApiError.badRequest("Your current password is incorrect");
    }
    user.password = req.body.password;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    setAuthCookies(res, user);
    res.json({ message: "Password updated" });
});

// @desc   Update name / phone (email is intentionally not editable here)
// @route  PUT /api/auth/profile
export const updateProfile = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    if (!user) throw ApiError.notFound("User not found");

    if (req.body.name !== undefined) user.name = req.body.name;
    if (req.body.phone !== undefined) user.phone = req.body.phone;

    await user.save({ validateModifiedOnly: true });
    res.json({ user: publicUser(user) });
});

/* ---------------------------------- addresses --------------------------------- */

export const listAddresses = asyncHandler(async (req, res) => {
    res.json(req.user.addresses || []);
});

export const addAddress = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    const isFirst = user.addresses.length === 0;
    user.addresses.push({ ...req.body, isDefault: isFirst || Boolean(req.body.isDefault) });
    if (req.body.isDefault || isFirst) {
        const added = user.addresses[user.addresses.length - 1];
        user.setDefaultAddress(added._id);
    }
    await user.save();
    res.status(201).json(user.addresses);
});

export const updateAddress = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    const address = user.addresses.id(req.params.id);
    if (!address) throw ApiError.notFound("Address not found");

    Object.entries(req.body).forEach(([key, value]) => {
        if (value !== undefined && key !== "isDefault") address[key] = value;
    });
    if (req.body.isDefault) user.setDefaultAddress(address._id);

    await user.save();
    res.json(user.addresses);
});

export const deleteAddress = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    const address = user.addresses.id(req.params.id);
    if (!address) throw ApiError.notFound("Address not found");

    const wasDefault = address.isDefault;
    address.deleteOne();
    if (wasDefault && user.addresses.length) user.addresses[0].isDefault = true;

    await user.save();
    res.json(user.addresses);
});

export const setDefaultAddress = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    if (!user.addresses.id(req.params.id)) throw ApiError.notFound("Address not found");
    user.setDefaultAddress(req.params.id);
    await user.save();
    res.json(user.addresses);
});

/* ---------------------------------- wishlist ---------------------------------- */

export const getWishlist = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).populate({
        path: "wishlist",
        match: { isActive: true },
    });
    res.json(user.wishlist || []);
});

export const toggleWishlist = asyncHandler(async (req, res) => {
    const { productId } = req.params;
    const user = await User.findById(req.user._id);
    const index = user.wishlist.findIndex((id) => String(id) === productId);

    if (index > -1) user.wishlist.splice(index, 1);
    else user.wishlist.push(productId);

    await user.save({ validateModifiedOnly: true });
    res.json({ wishlist: user.wishlist, saved: index === -1 });
});
