import mongoose from "mongoose";
import Product from "../models/Product.js";
import Review from "../models/Review.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import StockMovement from "../models/StockMovement.js";

/**
 * What a shopper is allowed to see.
 *
 * Stock counts per size stay, because the size buttons need them, but the
 * running sales totals, the restock threshold, the published flag and the
 * mongoose version key are shop business and are stripped for everyone who is
 * not an admin.
 */
const SHOP_HIDDEN = ["onlineSales", "offlineSales", "lowStockThreshold", "totalStock", "isActive", "__v"];

export const forViewer = (doc, user) => {
    const plain = typeof doc?.toJSON === "function" ? doc.toJSON() : { ...doc };
    if (user?.role === "admin") return plain;
    SHOP_HIDDEN.forEach((field) => delete plain[field]);
    return plain;
};

const SORT_MAP = {
    latest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    "price-asc": { price: 1 },
    "price-desc": { price: -1 },
    popular: { ratingCount: -1, ratingAverage: -1 },
    rating: { ratingAverage: -1, ratingCount: -1 },
    name: { name: 1 },
};

// @desc   List products with search, filters, sort and pagination
// @route  GET /api/products
export const getProducts = asyncHandler(async (req, res) => {
    const {
        keyword,
        category,
        colors,
        sizes,
        minPrice,
        maxPrice,
        featured,
        trending,
        inStock,
        sort = "latest",
        page = 1,
        limit = 12,
        includeInactive,
    } = req.query;

    const filter = {};
    // Only an admin may ask for hidden products.
    if (!(includeInactive && req.user?.role === "admin")) filter.isActive = true;

    if (keyword) {
        const safe = String(keyword).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const rx = new RegExp(safe, "i");
        filter.$or = [{ name: rx }, { category: rx }, { subCategory: rx }, { "variants.color": rx }];
    }
    if (category) filter.category = { $in: String(category).split(",") };
    if (colors) filter["variants.color"] = { $in: String(colors).split(",") };
    if (sizes) filter["variants.sizes.size"] = { $in: String(sizes).split(",") };
    if (minPrice !== undefined || maxPrice !== undefined) {
        filter.price = {};
        if (minPrice !== undefined) filter.price.$gte = Number(minPrice);
        if (maxPrice !== undefined) filter.price.$lte = Number(maxPrice);
    }
    if (featured) filter.featured = true;
    if (trending) filter.trending = true;
    if (inStock) filter.availableStock = { $gt: 0 };

    const skip = (page - 1) * limit;
    const [products, total] = await Promise.all([
        Product.find(filter).sort(SORT_MAP[sort] || SORT_MAP.latest).skip(skip).limit(limit),
        Product.countDocuments(filter),
    ]);

    res.json({
        products: products.map((p) => forViewer(p, req.user)),
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
        hasMore: skip + products.length < total,
    });
});

// @desc   Filter metadata (categories, colors, sizes, price range)
// @route  GET /api/products/meta
export const getProductMeta = asyncHandler(async (req, res) => {
    const [agg] = await Product.aggregate([
        { $match: { isActive: true } },
        {
            $group: {
                _id: null,
                categories: { $addToSet: "$category" },
                colors: { $addToSet: "$variants.color" },
                sizes: { $addToSet: "$variants.sizes.size" },
                minPrice: { $min: "$price" },
                maxPrice: { $max: "$price" },
            },
        },
    ]);

    const flat = (value) => [...new Set((value || []).flat(3).filter(Boolean))];
    const sizeOrder = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];

    res.json({
        categories: (agg?.categories || []).filter(Boolean).sort(),
        colors: flat(agg?.colors).sort(),
        sizes: flat(agg?.sizes).sort(
            (a, b) => (sizeOrder.indexOf(a) + 1 || 99) - (sizeOrder.indexOf(b) + 1 || 99)
        ),
        minPrice: agg?.minPrice ?? 0,
        maxPrice: agg?.maxPrice ?? 0,
    });
});

// @desc   One product, by id or slug
// @route  GET /api/products/:idOrSlug
export const getProductById = asyncHandler(async (req, res) => {
    const { idOrSlug } = req.params;
    const query = mongoose.isValidObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug };
    const product = await Product.findOne(query);

    if (!product) throw ApiError.notFound("Product not found");
    if (!product.isActive && req.user?.role !== "admin") throw ApiError.notFound("Product not found");

    res.json(forViewer(product, req.user));
});

// @desc   "You may also like"
// @route  GET /api/products/:idOrSlug/related
export const getRelatedProducts = asyncHandler(async (req, res) => {
    const { idOrSlug } = req.params;
    const query = mongoose.isValidObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug };
    const product = await Product.findOne(query).select("category _id");
    if (!product) throw ApiError.notFound("Product not found");

    const related = await Product.find({
        _id: { $ne: product._id },
        isActive: true,
        category: product.category,
    })
        .sort({ trending: -1, ratingCount: -1, createdAt: -1 })
        .limit(8);

    res.json(related.map((p) => forViewer(p, req.user)));
});

/* ------------------------------- admin writes -------------------------------- */

const logStock = (product, actor, type, quantity, reason) =>
    StockMovement.create({
        productId: product._id,
        productName: product.name,
        type,
        quantity,
        reason,
        actorType: actor?.type || "admin",
        actorId: actor?.id,
        actorName: actor?.name,
    }).catch(() => {});

// @route POST /api/products
export const createProduct = asyncHandler(async (req, res) => {
    const product = new Product(req.body);
    await product.save();
    await logStock(
        product,
        { type: "admin", id: req.user?._id, name: req.user?.name },
        "in",
        product.totalStock,
        "Product created"
    );
    res.status(201).json(product);
});

// @route PUT /api/products/:id
export const updateProduct = asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) throw ApiError.notFound("Product not found");

    const before = product.totalStock;
    Object.assign(product, req.body);
    await product.save();

    if (product.totalStock !== before) {
        await logStock(
            product,
            { type: "admin", id: req.user?._id, name: req.user?.name },
            "adjust",
            product.totalStock - before,
            "Edited in admin"
        );
    }

    res.json(product);
});

// @route DELETE /api/products/:id
export const deleteProduct = asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) throw ApiError.notFound("Product not found");

    await Promise.all([product.deleteOne(), Review.deleteMany({ productId: product._id })]);
    res.json({ message: "Product removed", _id: req.params.id });
});

// @desc  Publish / hide, feature, trend — one or many products at once
// @route POST /api/products/bulk
export const bulkUpdateProducts = asyncHandler(async (req, res) => {
    const { ids, action, value } = req.body;

    const fieldByAction = { publish: "isActive", feature: "featured", trend: "trending" };

    if (action === "delete") {
        await Promise.all([
            Product.deleteMany({ _id: { $in: ids } }),
            Review.deleteMany({ productId: { $in: ids } }),
        ]);
        return res.json({ message: `${ids.length} product(s) deleted`, ids });
    }

    const field = fieldByAction[action];
    if (!field) throw ApiError.badRequest("Unknown bulk action");

    const result = await Product.updateMany({ _id: { $in: ids } }, { $set: { [field]: Boolean(value) } });
    res.json({ message: `${result.modifiedCount} product(s) updated`, ids });
});
