import { z } from "zod";
import { objectId, paginationSchema, phone, zBool } from "./common.js";
import { SECTION_TYPES } from "../models/HomePageSection.js";
import { EXPENSE_CATEGORIES } from "../models/Expense.js";

export const listUsersSchema = {
    query: paginationSchema.extend({
        limit: z.coerce.number().int().min(1).max(100).default(20),
        keyword: z.string().trim().max(80).optional(),
        role: z.enum(["user", "admin"]).optional(),
    }),
};

export const updateUserSchema = {
    params: z.object({ id: objectId }),
    body: z.object({
        isBlocked: zBool.optional(),
        role: z.enum(["user", "admin"]).optional(),
    }),
};

const slide = z.object({
    title: z.string().trim().max(120).optional(),
    subtitle: z.string().trim().max(240).optional(),
    image: z.string().url().optional(),
    mobileImage: z.string().url().optional(),
    cta: z.string().trim().max(40).optional(),
    link: z.string().trim().max(200).optional(),
});

export const sectionBody = z.object({
    type: z.enum(SECTION_TYPES),
    title: z.string().trim().max(120).optional(),
    subtitle: z.string().trim().max(240).optional(),
    order: z.coerce.number().int().min(0).max(100).optional(),
    isActive: zBool.optional(),
    config: z.record(z.string(), z.unknown()).optional(),
    slides: z.array(slide).max(10).optional(),
    categories: z
        .array(
            z.object({
                title: z.string().trim().max(80),
                image: z.string().url().optional(),
                link: z.string().trim().max(200).optional(),
            })
        )
        .max(12)
        .optional(),
    reels: z
        .array(
            z.object({
                title: z.string().trim().max(80).optional(),
                video: z.string().url(),
                poster: z.string().url().optional(),
                link: z.string().trim().max(200).optional(),
            })
        )
        .max(12)
        .optional(),
    content: z.string().max(5000).optional(),
    styles: z.record(z.string(), z.unknown()).optional(),
});

export const createSectionSchema = { body: sectionBody };
export const updateSectionSchema = { params: z.object({ id: objectId }), body: sectionBody.partial() };
export const reorderSectionsSchema = {
    body: z.object({
        sectionOrders: z
            .array(z.object({ id: objectId, order: z.coerce.number().int().min(0).max(100) }))
            .min(1),
    }),
};

export const uploadSignatureSchema = {
    body: z.object({ folder: z.string().trim().regex(/^[a-z0-9/_-]{0,60}$/i).optional() }),
};

/* ------------------------------- stock admin --------------------------------- */

export const stockAuthSchema = {
    body: z.object({
        username: z.string().trim().toLowerCase().min(3).max(40),
        pin: z.string().regex(/^\d{6}$/, "Enter your 6-digit PIN"),
    }),
};

export const changePinSchema = {
    body: z.object({
        currentPin: z.string().regex(/^\d{6}$/, "Enter your current 6-digit PIN"),
        pin: z.string().regex(/^\d{6}$/, "The new PIN must be 6 digits"),
    }),
};

export const stockUpdateSchema = {
    params: z.object({ id: objectId }),
    body: z.object({
        action: z.enum(["in", "out", "adjust", "damage", "offline_sale"]),
        quantity: z.coerce.number().int().min(0).max(100000),
        size: z.string().trim().max(10).optional(),
        color: z.string().trim().max(40).optional(),
        price: z.coerce.number().min(0).max(1000000).optional(),
        reason: z.string().trim().max(200).optional(),
        customerName: z.string().trim().max(80).optional(),
        customerPhone: phone.optional(),
        paymentMode: z.enum(["Cash", "UPI", "Card", "Other"]).optional(),
    }),
};

export const offlineSaleSchema = {
    body: z.object({
        productId: objectId,
        quantity: z.coerce.number().int().min(1).max(1000),
        size: z.string().trim().min(1).max(10),
        color: z.string().trim().min(1).max(40),
        price: z.coerce.number().min(0).max(1000000).optional(),
        customerName: z.string().trim().max(80).optional(),
        customerPhone: phone.optional(),
        paymentMode: z.enum(["Cash", "UPI", "Card", "Other"]).optional(),
        notes: z.string().trim().max(300).optional(),
    }),
};

export const employeeSchema = {
    body: z.object({
        name: z.string().trim().min(2).max(80),
        email: z.string().trim().toLowerCase().email().optional().or(z.literal("")),
        phone: phone.optional(),
        department: objectId,
        role: z.string().trim().min(2).max(60),
        salary: z.coerce.number().min(0).max(10000000),
        status: z.enum(["active", "inactive", "terminated"]).optional(),
        joinDate: z.string().optional(),
        address: z
            .object({
                street: z.string().trim().max(200).optional(),
                city: z.string().trim().max(80).optional(),
                state: z.string().trim().max(80).optional(),
                pincode: z.string().trim().max(10).optional(),
            })
            .optional(),
    }),
};

export const expenseSchema = {
    body: z.object({
        title: z.string().trim().min(2).max(120),
        amount: z.coerce.number().min(0).max(10000000),
        category: z.enum(EXPENSE_CATEGORIES),
        description: z.string().trim().max(500).optional(),
        date: z.string().optional(),
    }),
};

export const dateRangeSchema = {
    query: z.object({
        from: z.iso.date().optional(),
        to: z.iso.date().optional(),
        keyword: z.string().trim().max(80).optional(),
        category: z.enum(EXPENSE_CATEGORIES).optional(),
        status: z.enum(["active", "inactive", "terminated"]).optional(),
        lowStock: zBool.optional(),
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
    }),
};
