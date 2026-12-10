import { z } from "zod";
import { addressSchema, email, idParam, objectId, password, phone } from "./common.js";

export const registerSchema = {
    body: z.object({
        name: z.string().trim().min(2, "Enter your name").max(80),
        email,
        password,
        phone: phone.optional(),
    }),
};

export const loginSchema = {
    body: z.object({
        email,
        password: z.string().min(1, "Enter your password").max(128),
    }),
};

export const forgotPasswordSchema = { body: z.object({ email }) };

export const resetPasswordSchema = {
    body: z.object({
        token: z.string().min(10, "Invalid reset link"),
        email,
        password,
    }),
};

export const changePasswordSchema = {
    body: z.object({
        currentPassword: z.string().min(1, "Enter your current password"),
        password,
    }),
};

export const updateProfileSchema = {
    body: z.object({
        name: z.string().trim().min(2).max(80).optional(),
        phone: phone.optional(),
    }),
};

export const addAddressSchema = { body: addressSchema };
export const updateAddressSchema = { params: z.object({ id: objectId }), body: addressSchema.partial() };
export const addressIdParam = { params: idParam.shape ? idParam : z.object({ id: objectId }) };
export const wishlistParam = { params: z.object({ productId: objectId }) };
