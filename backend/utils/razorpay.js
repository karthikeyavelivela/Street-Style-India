import crypto from "crypto";
import Razorpay from "razorpay";
import env from "../config/env.js";
import ApiError from "../utils/ApiError.js";

let client = null;

export const getRazorpay = () => {
    if (!env.razorpayEnabled) {
        throw ApiError.badRequest("Online payment is not configured. Please choose Cash on Delivery.");
    }
    if (!client) {
        client = new Razorpay({ key_id: env.RAZORPAY_KEY_ID, key_secret: env.RAZORPAY_KEY_SECRET });
    }
    return client;
};

/** Amount in paise, as Razorpay expects. */
export const createRazorpayOrder = async ({ amount, receipt, notes }) => {
    const rzp = getRazorpay();
    return rzp.orders.create({
        amount: Math.round(amount * 100),
        currency: "INR",
        receipt: String(receipt),
        notes,
    });
};

/** HMAC check on order_id|payment_id — the only proof a payment is real. */
export const verifyPaymentSignature = ({ razorpayOrderId, razorpayPaymentId, signature }) => {
    if (!env.razorpayEnabled) return false;
    const expected = crypto
        .createHmac("sha256", env.RAZORPAY_KEY_SECRET)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");
    try {
        return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(signature)));
    } catch {
        return false;
    }
};

/** Webhook bodies are verified against the raw bytes, not the parsed JSON. */
export const verifyWebhookSignature = (rawBody, signature) => {
    if (!env.RAZORPAY_WEBHOOK_SECRET) return false;
    const expected = crypto
        .createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET)
        .update(rawBody)
        .digest("hex");
    try {
        return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(signature)));
    } catch {
        return false;
    }
};
