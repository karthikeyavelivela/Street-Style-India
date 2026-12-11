import { z } from "zod";
import { addressSchema, cartItemSchema, objectId, paginationSchema, zBool } from "./common.js";
import { ORDER_STATUSES } from "../models/Order.js";

export const createOrderSchema = {
    body: z
        .object({
            paymentMethod: z.enum(["COD", "Razorpay"]).default("COD"),
            useCart: zBool.default(true),
            items: z.array(cartItemSchema).max(50).optional(),
            addressId: objectId.optional(),
            shippingAddress: addressSchema.omit({ label: true, isDefault: true }).optional(),
        })
        // Prices are never accepted from the browser: no total/amount field exists here.
        .refine((v) => v.addressId || v.shippingAddress, {
            message: "Choose a saved address or enter a new one",
            path: ["shippingAddress"],
        }),
};

export const verifyPaymentSchema = {
    params: z.object({ id: objectId }),
    body: z.object({
        razorpayOrderId: z.string().min(5),
        razorpayPaymentId: z.string().min(5),
        signature: z.string().min(10),
    }),
};

export const listMyOrdersSchema = { query: paginationSchema.extend({ limit: z.coerce.number().int().min(1).max(50).default(10) }) };

export const listAllOrdersSchema = {
    query: paginationSchema.extend({
        limit: z.coerce.number().int().min(1).max(100).default(20),
        status: z.enum(ORDER_STATUSES).optional(),
        paymentStatus: z.enum(["Pending", "Paid", "Failed", "Refunded"]).optional(),
        from: z.iso.date().optional(),
        to: z.iso.date().optional(),
        keyword: z.string().trim().max(80).optional(),
    }),
};

export const updateStatusSchema = {
    params: z.object({ id: objectId }),
    body: z.object({
        status: z.enum(ORDER_STATUSES),
        note: z.string().trim().max(300).optional(),
    }),
};

export const updatePaymentSchema = {
    params: z.object({ id: objectId }),
    body: z.object({ paymentStatus: z.enum(["Pending", "Paid", "Failed", "Refunded"]) }),
};

export const cancelRequestSchema = {
    params: z.object({ id: objectId }),
    body: z.object({ reason: z.string().trim().max(300).optional() }),
};

export const cancelResponseSchema = {
    params: z.object({ id: objectId }),
    body: z.object({ decision: z.enum(["Accepted", "Rejected"]) }),
};
