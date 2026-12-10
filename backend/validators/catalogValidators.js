import { z } from "zod";
import { cartItemSchema, objectId, paginationSchema, zBool } from "./common.js";

const sizeRow = z.object({
    size: z.string().trim().min(1).max(10),
    stock: z.coerce.number().int().min(0).max(100000).default(0),
});

const variant = z.object({
    color: z.string().trim().min(1).max(40),
    colorHex: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #DC143C").optional(),
    images: z.array(z.string().url("Each image must be a URL")).max(10).default([]),
    sizes: z.array(sizeRow).min(1, "Add at least one size").max(20),
});

export const productBody = z.object({
    name: z.string().trim().min(2).max(140),
    category: z.string().trim().min(2).max(60),
    subCategory: z.string().trim().max(60).optional(),
    price: z.coerce.number().min(1, "Price must be at least ₹1").max(1000000),
    compareAtPrice: z.coerce.number().min(0).max(1000000).optional(),
    discount: z.coerce.number().min(0).max(90).default(0),
    description: z.string().trim().min(10, "Write at least a line of description").max(5000),
    sizeChart: z.string().max(5000).optional(),
    images: z.array(z.string().url()).max(10).default([]),
    variants: z.array(variant).max(20).default([]),
    lowStockThreshold: z.coerce.number().int().min(0).max(1000).optional(),
    sku: z.string().trim().max(40).optional(),
    isActive: zBool.optional(),
    featured: zBool.optional(),
    trending: zBool.optional(),
    tag: z.enum(["hot", "new", "sale", "others"]).optional(),
    tagColor: z.string().trim().max(20).optional(),
    metaTitle: z.string().trim().max(70).optional(),
    metaDescription: z.string().trim().max(170).optional(),
});

export const createProductSchema = { body: productBody };
export const updateProductSchema = { params: z.object({ id: objectId }), body: productBody.partial() };

export const bulkProductSchema = {
    body: z.object({
        ids: z.array(objectId).min(1, "Select at least one product").max(200),
        action: z.enum(["publish", "feature", "trend", "delete"]),
        value: zBool.optional(),
    }),
};

export const listProductsSchema = {
    query: paginationSchema.extend({
        keyword: z.string().trim().max(80).optional(),
        category: z.string().trim().max(200).optional(),
        colors: z.string().trim().max(200).optional(),
        sizes: z.string().trim().max(100).optional(),
        minPrice: z.coerce.number().min(0).optional(),
        maxPrice: z.coerce.number().min(0).optional(),
        featured: zBool.optional(),
        trending: zBool.optional(),
        inStock: zBool.optional(),
        includeInactive: zBool.optional(),
        sort: z
            .enum(["latest", "oldest", "price-asc", "price-desc", "popular", "rating", "name"])
            .default("latest"),
    }),
};

export const idOrSlugParam = { params: z.object({ idOrSlug: z.string().trim().min(1).max(160) }) };

/* ----------------------------------- cart ------------------------------------ */

export const addToCartSchema = { body: cartItemSchema };
export const updateCartItemSchema = {
    params: z.object({ itemId: objectId }),
    body: z.object({ quantity: z.coerce.number().int().min(1).max(10) }),
};
export const cartItemParam = { params: z.object({ itemId: objectId }) };
export const mergeCartSchema = {
    body: z.object({ items: z.array(cartItemSchema).max(50).default([]) }),
};

/* ---------------------------------- reviews ---------------------------------- */

export const createReviewSchema = {
    body: z.object({
        productId: objectId,
        rating: z.coerce.number().int().min(1).max(5),
        title: z.string().trim().max(120).optional(),
        comment: z.string().trim().min(5, "Write a few words").max(2000),
    }),
};

export const updateReviewSchema = {
    params: z.object({ id: objectId }),
    body: z.object({
        rating: z.coerce.number().int().min(1).max(5).optional(),
        title: z.string().trim().max(120).optional(),
        comment: z.string().trim().min(5).max(2000).optional(),
        status: z.enum(["published", "hidden"]).optional(),
    }),
};

export const listReviewsSchema = {
    query: paginationSchema.extend({
        productId: objectId.optional(),
        status: z.enum(["published", "hidden", "all"]).optional(),
    }),
};
