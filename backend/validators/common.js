import { z } from "zod";

/**
 * Query strings carry booleans as text. z.coerce.boolean() would turn the
 * string "false" into true, so this parses the actual words.
 */
export const zBool = z
    .union([z.boolean(), z.enum(["true", "false", "1", "0", ""])])
    .transform((v) => v === true || v === "true" || v === "1");

export const objectId = z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid id");

export const idParam = z.object({ id: objectId });

export const email = z.string().trim().toLowerCase().email("Enter a valid email address");

export const password = z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long")
    .regex(/[a-zA-Z]/, "Password must contain a letter")
    .regex(/[0-9]/, "Password must contain a number");

export const phone = z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number");

export const pincode = z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit pincode");

export const addressSchema = z.object({
    label: z.string().trim().max(40).optional(),
    fullName: z.string().trim().min(2, "Enter the full name").max(80),
    phone,
    addressLine1: z.string().trim().min(5, "Enter the house / street").max(200),
    addressLine2: z.string().trim().max(200).optional().default(""),
    city: z.string().trim().min(2).max(80),
    state: z.string().trim().min(2).max(80),
    pincode,
    country: z.string().trim().max(80).optional().default("India"),
    isDefault: zBool.optional(),
});

export const cartItemSchema = z.object({
    productId: objectId,
    quantity: z.coerce.number().int().min(1).max(10).default(1),
    size: z.string().trim().min(1).max(10),
    color: z.string().trim().min(1).max(40),
});

export const paginationSchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(12),
});
