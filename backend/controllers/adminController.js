import HomePageSection from "../models/HomePageSection.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Review from "../models/Review.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { createUploadSignature } from "../utils/cloudinaryUpload.js";

const startOfDay = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// @desc   Dashboard: sales today/week/month, status split, top products, low stock
// @route  GET /api/admin/dashboard
export const getDashboardStats = asyncHandler(async (req, res) => {
    const today = startOfDay();
    const weekAgo = new Date(today.getTime() - 6 * 86400000);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const sixMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 5, 1);

    // Cancelled/Returned orders are not revenue.
    const revenueMatch = { status: { $nin: ["Cancelled", "Returned"] } };

    const sumSince = (since) => [
        { $match: { ...revenueMatch, createdAt: { $gte: since } } },
        { $group: { _id: null, revenue: { $sum: "$totalAmount" }, orders: { $sum: 1 } } },
    ];

    const [
        todayAgg,
        weekAgg,
        monthAgg,
        allAgg,
        byStatus,
        monthlySeries,
        topProducts,
        lowStock,
        counts,
        recentOrders,
        pendingReviews,
    ] = await Promise.all([
        Order.aggregate(sumSince(today)),
        Order.aggregate(sumSince(weekAgo)),
        Order.aggregate(sumSince(monthStart)),
        Order.aggregate([{ $match: revenueMatch }, { $group: { _id: null, revenue: { $sum: "$totalAmount" }, orders: { $sum: 1 } } }]),
        Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
        Order.aggregate([
            { $match: { ...revenueMatch, createdAt: { $gte: sixMonthsAgo } } },
            {
                $group: {
                    _id: { y: { $year: "$createdAt" }, m: { $month: "$createdAt" } },
                    revenue: { $sum: "$totalAmount" },
                    orders: { $sum: 1 },
                },
            },
            { $sort: { "_id.y": 1, "_id.m": 1 } },
        ]),
        Order.aggregate([
            { $match: revenueMatch },
            { $unwind: "$items" },
            {
                $group: {
                    _id: "$items.productId",
                    name: { $first: "$items.name" },
                    image: { $first: "$items.image" },
                    unitsSold: { $sum: "$items.quantity" },
                    revenue: { $sum: "$items.lineTotal" },
                },
            },
            { $sort: { unitsSold: -1 } },
            { $limit: 8 },
        ]),
        Product.find({ isActive: true, $expr: { $lte: ["$availableStock", "$lowStockThreshold"] } })
            .select("name images availableStock lowStockThreshold category")
            .sort({ availableStock: 1 })
            .limit(12),
        Promise.all([
            Order.countDocuments(),
            Product.countDocuments(),
            User.countDocuments({ role: "user" }),
            Review.countDocuments(),
        ]),
        Order.find().sort({ createdAt: -1 }).limit(8).populate("userId", "name email"),
        Review.countDocuments({ status: "hidden" }),
    ]);

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const revenueData = monthlySeries.map((m) => ({
        name: `${monthNames[m._id.m - 1]} ${String(m._id.y).slice(2)}`,
        revenue: m.revenue,
        orders: m.orders,
    }));

    const categoryData = await Product.aggregate([
        { $group: { _id: "$category", value: { $sum: 1 } } },
        { $project: { _id: 0, name: "$_id", value: 1 } },
        { $sort: { value: -1 } },
    ]);

    const statusMap = byStatus.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {});
    const [totalOrders, totalProducts, totalUsers, totalReviews] = counts;

    res.json({
        totalOrders,
        totalProducts,
        totalUsers,
        totalReviews,
        pendingReviews,
        totalRevenue: allAgg[0]?.revenue || 0,
        todayRevenue: todayAgg[0]?.revenue || 0,
        todayOrders: todayAgg[0]?.orders || 0,
        weeklyRevenue: weekAgg[0]?.revenue || 0,
        weeklyOrders: weekAgg[0]?.orders || 0,
        monthlyRevenue: monthAgg[0]?.revenue || 0,
        monthlyOrders: monthAgg[0]?.orders || 0,
        ordersByStatus: statusMap,
        revenueData,
        categoryData,
        topProducts,
        lowStockProducts: lowStock,
        recentOrders,
    });
});

/* ----------------------------------- users ----------------------------------- */

// @route GET /api/admin/users
export const getAllUsers = asyncHandler(async (req, res) => {
    const { keyword, role, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (role) filter.role = role;
    if (keyword) {
        const rx = new RegExp(String(keyword).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
    }

    const [users, total] = await Promise.all([
        User.find(filter)
            .select("-password -resetTokenHash -resetTokenExpires")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit),
        User.countDocuments(filter),
    ]);

    // Order count + spend per listed user, in one query.
    const spend = await Order.aggregate([
        { $match: { userId: { $in: users.map((u) => u._id) }, status: { $nin: ["Cancelled", "Returned"] } } },
        { $group: { _id: "$userId", orders: { $sum: 1 }, spent: { $sum: "$totalAmount" } } },
    ]);
    const spendMap = new Map(spend.map((s) => [String(s._id), s]));

    res.json({
        users: users.map((u) => ({
            ...u.toObject(),
            orderCount: spendMap.get(String(u._id))?.orders || 0,
            totalSpent: spendMap.get(String(u._id))?.spent || 0,
        })),
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
    });
});

// @route PUT /api/admin/users/:id
export const updateUser = asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) throw ApiError.notFound("User not found");

    if (String(user._id) === String(req.user._id) && req.body.role && req.body.role !== "admin") {
        throw ApiError.badRequest("You cannot remove your own admin access");
    }

    if (req.body.isBlocked !== undefined) {
        user.isBlocked = req.body.isBlocked;
        // Blocking must take effect immediately, not when the token expires.
        user.tokenVersion = (user.tokenVersion || 0) + 1;
    }
    if (req.body.role !== undefined) user.role = req.body.role;

    await user.save({ validateModifiedOnly: true });
    res.json({ _id: user._id, role: user.role, isBlocked: user.isBlocked });
});

/* ---------------------------------- sections --------------------------------- */

// @route GET /api/admin/sections
export const getSections = asyncHandler(async (req, res) => {
    res.json(await HomePageSection.find({}).sort({ order: 1 }));
});

// @route GET /api/sections   (public)
export const getActiveSections = asyncHandler(async (req, res) => {
    res.json(await HomePageSection.find({ isActive: true }).sort({ order: 1 }));
});

// @route POST /api/admin/sections
export const createSection = asyncHandler(async (req, res) => {
    let { order } = req.body;
    if (order === undefined || order === null) {
        const last = await HomePageSection.findOne({}).sort({ order: -1 }).select("order").lean();
        order = (last?.order ?? -1) + 1;
    }
    const section = await HomePageSection.create({ ...req.body, order });
    res.status(201).json(section);
});

// @route PUT /api/admin/sections/:id
export const updateSection = asyncHandler(async (req, res) => {
    const section = await HomePageSection.findByIdAndUpdate(
        req.params.id,
        { $set: req.body },
        { new: true, runValidators: true }
    );
    if (!section) throw ApiError.notFound("Section not found");
    res.json(section);
});

// @route DELETE /api/admin/sections/:id
export const deleteSection = asyncHandler(async (req, res) => {
    const section = await HomePageSection.findByIdAndDelete(req.params.id);
    if (!section) throw ApiError.notFound("Section not found");
    res.json({ message: "Section deleted", _id: req.params.id });
});

// @route PUT /api/admin/sections/reorder
export const reorderSections = asyncHandler(async (req, res) => {
    const { sectionOrders } = req.body;
    await HomePageSection.bulkWrite(
        sectionOrders.map(({ id, order }) => ({
            updateOne: { filter: { _id: id }, update: { $set: { order } } },
        }))
    );
    res.json(await HomePageSection.find({}).sort({ order: 1 }));
});

/* ------------------------------ image uploads -------------------------------- */

// @desc  Signature for a direct-to-Cloudinary upload. Admin only.
// @route POST /api/admin/uploads/signature
export const getUploadSignature = asyncHandler(async (req, res) => {
    res.json(createUploadSignature({ folder: req.body?.folder }));
});
