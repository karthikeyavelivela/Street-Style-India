import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Review from "../models/Review.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

/** Keeps the product's rating summary in step with its reviews. */
const refreshProductRating = async (productId) => {
    const [agg] = await Review.aggregate([
        { $match: { productId, status: "published" } },
        { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);
    await Product.findByIdAndUpdate(productId, {
        ratingAverage: Math.round((agg?.avg || 0) * 10) / 10,
        ratingCount: agg?.count || 0,
    });
};

// @route GET /api/reviews
export const getReviews = asyncHandler(async (req, res) => {
    const { productId, status, page = 1, limit = 10 } = req.query;

    const filter = {};
    if (productId) filter.productId = productId;
    // Only an admin may list hidden reviews.
    if (req.user?.role === "admin" && status) {
        if (status !== "all") filter.status = status;
    } else {
        filter.status = "published";
    }

    /* A shopper sees who wrote it and what they said, nothing that identifies
       the account or the order behind it. */
    const fields = req.user?.role === "admin" ? "" : "-userId -orderId -updatedAt -__v";

    const [reviews, total, breakdown] = await Promise.all([
        Review.find(filter)
            .select(fields)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .populate("productId", "name images slug"),
        Review.countDocuments(filter),
        productId
            ? Review.aggregate([
                  { $match: { productId: filter.productId, status: "published" } },
                  { $group: { _id: "$rating", count: { $sum: 1 } } },
              ])
            : Promise.resolve([]),
    ]);

    const stars = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    breakdown.forEach((b) => {
        stars[b._id] = b.count;
    });

    res.json({
        reviews,
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
        breakdown: stars,
    });
});

// @desc  Can the signed-in customer review this product?
// @route GET /api/reviews/can-review/:productId
export const canReview = asyncHandler(async (req, res) => {
    const { productId } = req.params;
    const [purchased, existing] = await Promise.all([
        Order.exists({
            userId: req.user._id,
            "items.productId": productId,
            status: { $in: ["Delivered", "Shipped"] },
        }),
        Review.exists({ userId: req.user._id, productId }),
    ]);

    res.json({
        canReview: Boolean(purchased) && !existing,
        reason: !purchased
            ? "Only customers who bought this product can review it"
            : existing
              ? "You have already reviewed this product"
              : null,
    });
});

// @desc  Create a review — purchase required
// @route POST /api/reviews
export const createReview = asyncHandler(async (req, res) => {
    const { productId, rating, title, comment } = req.body;

    const product = await Product.findById(productId).select("_id name");
    if (!product) throw ApiError.notFound("Product not found");

    const order = await Order.findOne({
        userId: req.user._id,
        "items.productId": productId,
        status: { $in: ["Delivered", "Shipped"] },
    }).select("_id");

    if (!order) {
        throw ApiError.forbidden("Only customers who bought this product can review it");
    }

    if (await Review.exists({ userId: req.user._id, productId })) {
        throw ApiError.conflict("You have already reviewed this product");
    }

    const review = await Review.create({
        productId,
        userId: req.user._id,
        orderId: order._id,
        name: req.user.name,
        rating,
        title,
        comment,
        verifiedPurchase: true,
    });

    await refreshProductRating(product._id);
    res.status(201).json(review);
});

// @desc  Edit own review (or any review, as admin)
// @route PUT /api/reviews/:id
export const updateReview = asyncHandler(async (req, res) => {
    const review = await Review.findById(req.params.id);
    if (!review) throw ApiError.notFound("Review not found");

    const isOwner = String(review.userId) === String(req.user._id);
    const isAdmin = req.user.role === "admin";
    if (!isOwner && !isAdmin) throw ApiError.forbidden("Not your review");

    if (req.body.rating !== undefined) review.rating = req.body.rating;
    if (req.body.title !== undefined) review.title = req.body.title;
    if (req.body.comment !== undefined) review.comment = req.body.comment;
    // Only an admin can publish or hide.
    if (req.body.status !== undefined && isAdmin) review.status = req.body.status;

    await review.save();
    await refreshProductRating(review.productId);
    res.json(review);
});

// @route DELETE /api/reviews/:id
export const deleteReview = asyncHandler(async (req, res) => {
    const review = await Review.findById(req.params.id);
    if (!review) throw ApiError.notFound("Review not found");

    const isOwner = String(review.userId) === String(req.user._id);
    if (!isOwner && req.user.role !== "admin") throw ApiError.forbidden("Not your review");

    const { productId } = review;
    await review.deleteOne();
    await refreshProductRating(productId);
    res.json({ message: "Review removed", _id: req.params.id });
});
