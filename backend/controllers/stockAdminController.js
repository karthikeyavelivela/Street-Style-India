import Department from "../models/Department.js";
import Employee from "../models/Employee.js";
import Expense from "../models/Expense.js";
import OfflineSale from "../models/OfflineSale.js";
import Product from "../models/Product.js";
import StockAdmin from "../models/StockAdmin.js";
import StockMovement from "../models/StockMovement.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { createUploadSignature } from "../utils/cloudinaryUpload.js";
import { clearStockAdminCookie, setStockAdminCookie } from "../utils/tokens.js";

const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

const startOfDay = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

const actorOf = (req) => ({ type: "stockAdmin", id: req.stockAdmin._id, name: req.stockAdmin.name });

/* ----------------------------------- auth ------------------------------------ */

// @desc  Sign in with username + 6-digit PIN
// @route POST /api/admin-main/auth
export const authenticateStockAdmin = asyncHandler(async (req, res) => {
    const { username, pin } = req.body;

    const stockAdmin = await StockAdmin.findOne({ username, isActive: true }).select("+pin");
    if (!stockAdmin) throw ApiError.unauthorized("Username or PIN is incorrect");

    if (stockAdmin.isLocked()) {
        throw ApiError.forbidden(
            `Too many wrong PINs. Try again after ${stockAdmin.lockedUntil.toLocaleTimeString()}.`
        );
    }

    if (!(await stockAdmin.matchPin(pin))) {
        stockAdmin.failedAttempts = (stockAdmin.failedAttempts || 0) + 1;
        if (stockAdmin.failedAttempts >= MAX_FAILED) {
            stockAdmin.lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
            stockAdmin.failedAttempts = 0;
        }
        await stockAdmin.save({ validateModifiedOnly: true });
        throw ApiError.unauthorized("Username or PIN is incorrect");
    }

    stockAdmin.failedAttempts = 0;
    stockAdmin.lockedUntil = undefined;
    stockAdmin.lastLogin = new Date();
    await stockAdmin.save({ validateModifiedOnly: true });

    setStockAdminCookie(res, stockAdmin);
    res.json({ stockAdmin: { _id: stockAdmin._id, name: stockAdmin.name, username: stockAdmin.username } });
});

// @route POST /api/admin-main/logout
export const logoutStockAdmin = asyncHandler(async (req, res) => {
    clearStockAdminCookie(res);
    res.json({ message: "Signed out" });
});

// @route GET /api/admin-main/me
export const stockAdminMe = asyncHandler(async (req, res) => {
    res.json({
        stockAdmin: {
            _id: req.stockAdmin._id,
            name: req.stockAdmin.name,
            username: req.stockAdmin.username,
        },
    });
});

// @route POST /api/admin-main/change-pin
export const changePin = asyncHandler(async (req, res) => {
    const stockAdmin = await StockAdmin.findById(req.stockAdmin._id).select("+pin");
    if (!(await stockAdmin.matchPin(req.body.currentPin))) {
        throw ApiError.badRequest("Your current PIN is incorrect");
    }
    stockAdmin.pin = req.body.pin;
    await stockAdmin.save();
    clearStockAdminCookie(res);
    res.json({ message: "PIN updated. Please sign in again." });
});

/* --------------------------------- dashboard --------------------------------- */

// @route GET /api/admin-main/dashboard
export const getDashboardStats = asyncHandler(async (req, res) => {
    const today = startOfDay();
    const weekAgo = new Date(today.getTime() - 6 * 86400000);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    const salesSince = (since) => [
        { $match: { date: { $gte: since } } },
        { $group: { _id: null, revenue: { $sum: "$total" }, units: { $sum: "$quantity" }, count: { $sum: 1 } } },
    ];

    const [
        totalProducts,
        totalEmployees,
        allSales,
        todaySales,
        weekSales,
        monthSales,
        allExpenses,
        monthExpenses,
        expenseByCategory,
        stockAgg,
        lowStock,
        dailySeries,
        topSellers,
    ] = await Promise.all([
        Product.countDocuments(),
        Employee.countDocuments({ status: "active" }),
        OfflineSale.aggregate([
            { $group: { _id: null, revenue: { $sum: "$total" }, units: { $sum: "$quantity" } } },
        ]),
        OfflineSale.aggregate(salesSince(today)),
        OfflineSale.aggregate(salesSince(weekAgo)),
        OfflineSale.aggregate(salesSince(monthStart)),
        Expense.aggregate([{ $group: { _id: null, total: { $sum: "$amount" } } }]),
        Expense.aggregate([
            { $match: { date: { $gte: monthStart } } },
            { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
        Expense.aggregate([
            { $match: { date: { $gte: monthStart } } },
            { $group: { _id: "$category", value: { $sum: "$amount" } } },
            { $project: { _id: 0, name: "$_id", value: 1 } },
        ]),
        Product.aggregate([
            {
                $group: {
                    _id: null,
                    totalStock: { $sum: "$totalStock" },
                    availableStock: { $sum: "$availableStock" },
                    onlineSales: { $sum: "$onlineSales" },
                    offlineSales: { $sum: "$offlineSales" },
                    stockValue: { $sum: { $multiply: ["$availableStock", "$price"] } },
                },
            },
        ]),
        Product.find({ $expr: { $lte: ["$availableStock", "$lowStockThreshold"] } })
            .select("name images availableStock lowStockThreshold category price")
            .sort({ availableStock: 1 })
            .limit(15),
        OfflineSale.aggregate([
            { $match: { date: { $gte: weekAgo } } },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
                    revenue: { $sum: "$total" },
                    units: { $sum: "$quantity" },
                },
            },
            { $sort: { _id: 1 } },
        ]),
        OfflineSale.aggregate([
            { $group: { _id: "$productName", units: { $sum: "$quantity" }, revenue: { $sum: "$total" } } },
            { $sort: { units: -1 } },
            { $limit: 8 },
        ]),
    ]);

    res.json({
        totalProducts,
        totalEmployees,
        totalOfflineSales: allSales[0]?.revenue || 0,
        totalOfflineQuantity: allSales[0]?.units || 0,
        todaySales: todaySales[0]?.revenue || 0,
        todayUnits: todaySales[0]?.units || 0,
        weekSales: weekSales[0]?.revenue || 0,
        monthSales: monthSales[0]?.revenue || 0,
        totalExpenses: allExpenses[0]?.total || 0,
        monthlyExpenses: monthExpenses[0]?.total || 0,
        expenseByCategory,
        totalStock: stockAgg[0]?.totalStock || 0,
        availableStock: stockAgg[0]?.availableStock || 0,
        onlineSalesUnits: stockAgg[0]?.onlineSales || 0,
        offlineSalesUnits: stockAgg[0]?.offlineSales || 0,
        stockValue: Math.round(stockAgg[0]?.stockValue || 0),
        lowStockAlerts: lowStock.length,
        lowStockProducts: lowStock,
        salesSeries: dailySeries.map((d) => ({ name: d._id.slice(5), revenue: d.revenue, units: d.units })),
        topSellers,
        profitThisMonth: (monthSales[0]?.revenue || 0) - (monthExpenses[0]?.total || 0),
    });
});

/* ---------------------------------- products --------------------------------- */

// @route GET /api/admin-main/products
export const getProducts = asyncHandler(async (req, res) => {
    const { keyword, lowStock, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (keyword) {
        const rx = new RegExp(String(keyword).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        filter.$or = [{ name: rx }, { category: rx }, { sku: rx }, { "variants.color": rx }];
    }
    if (lowStock) filter.$expr = { $lte: ["$availableStock", "$lowStockThreshold"] };

    const [products, total] = await Promise.all([
        Product.find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit),
        Product.countDocuments(filter),
    ]);

    const sales = await OfflineSale.aggregate([
        { $match: { productId: { $in: products.map((p) => p._id) } } },
        { $group: { _id: "$productId", units: { $sum: "$quantity" }, revenue: { $sum: "$total" } } },
    ]);
    const salesMap = new Map(sales.map((s) => [String(s._id), s]));

    res.json({
        products: products.map((p) => ({
            ...p.toObject(),
            offlineSalesTotal: salesMap.get(String(p._id))?.units || 0,
            offlineRevenueTotal: salesMap.get(String(p._id))?.revenue || 0,
        })),
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
    });
});

// @route POST /api/admin-main/products
export const createProduct = asyncHandler(async (req, res) => {
    const product = new Product(req.body);
    await product.save();
    await StockMovement.create({
        productId: product._id,
        productName: product.name,
        type: "in",
        quantity: product.totalStock,
        reason: "Product created in stock panel",
        ...{ actorType: "stockAdmin", actorId: req.stockAdmin._id, actorName: req.stockAdmin.name },
    });
    res.status(201).json(product);
});

// @route PUT /api/admin-main/products/:id
export const updateProduct = asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) throw ApiError.notFound("Product not found");

    const before = product.totalStock;
    Object.assign(product, req.body);
    await product.save();

    if (product.totalStock !== before) {
        await StockMovement.create({
            productId: product._id,
            productName: product.name,
            type: "adjust",
            quantity: product.totalStock - before,
            reason: "Edited in stock panel",
            actorType: "stockAdmin",
            actorId: req.stockAdmin._id,
            actorName: req.stockAdmin.name,
        });
    }

    res.json(product);
});

// @route DELETE /api/admin-main/products/:id
export const deleteProduct = asyncHandler(async (req, res) => {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) throw ApiError.notFound("Product not found");
    res.json({ message: "Product deleted", _id: req.params.id });
});

/**
 * Stock in / out / adjust / damage, per variant when a size+colour is given.
 * @route PUT /api/admin-main/products/:id/stock
 */
export const updateProductStock = asyncHandler(async (req, res) => {
    const { action, quantity, size, color, reason } = req.body;

    const product = await Product.findById(req.params.id);
    if (!product) throw ApiError.notFound("Product not found");

    const applyToVariant = (delta) => {
        const variant = product.variants.find((v) => v.color === color);
        if (!variant) throw ApiError.badRequest(`No "${color}" variant on this product`);
        const sizeObj = variant.sizes.find((s) => s.size === size);
        if (!sizeObj) throw ApiError.badRequest(`No size "${size}" in ${color}`);
        const next = (sizeObj.stock || 0) + delta;
        if (next < 0) throw ApiError.badRequest(`Only ${sizeObj.stock} in stock for ${color} / ${size}`);
        sizeObj.stock = next;
    };

    const spreadAcrossVariants = (delta) => {
        if (!product.variants.length) {
            product.totalStock = Math.max(0, (product.totalStock || 0) + delta);
            return;
        }
        const rows = product.variants.flatMap((v) => v.sizes);
        if (!rows.length) return;
        const per = Math.floor(Math.abs(delta) / rows.length) || 0;
        let left = Math.abs(delta) - per * rows.length;
        rows.forEach((row) => {
            let share = per + (left > 0 ? 1 : 0);
            if (left > 0) left -= 1;
            row.stock = Math.max(0, (row.stock || 0) + (delta >= 0 ? share : -share));
        });
    };

    let movementType = action;
    switch (action) {
        case "in":
            if (size && color) applyToVariant(quantity);
            else spreadAcrossVariants(quantity);
            break;
        case "out":
        case "damage":
            if (size && color) applyToVariant(-quantity);
            else spreadAcrossVariants(-quantity);
            break;
        case "adjust": {
            // Sets the absolute stock for one variant row, or the whole product.
            if (size && color) {
                const variant = product.variants.find((v) => v.color === color);
                const sizeObj = variant?.sizes.find((s) => s.size === size);
                if (!sizeObj) throw ApiError.badRequest(`No size "${size}" in ${color}`);
                sizeObj.stock = quantity;
            } else {
                const rows = product.variants.flatMap((v) => v.sizes);
                if (rows.length) {
                    const per = Math.floor(quantity / rows.length);
                    let left = quantity - per * rows.length;
                    rows.forEach((row) => {
                        row.stock = per + (left > 0 ? 1 : 0);
                        if (left > 0) left -= 1;
                    });
                } else {
                    product.totalStock = quantity;
                }
            }
            break;
        }
        case "offline_sale": {
            if (size && color) applyToVariant(-quantity);
            else spreadAcrossVariants(-quantity);
            product.offlineSales = (product.offlineSales || 0) + quantity;
            movementType = "offline-sale";
            break;
        }
        default:
            throw ApiError.badRequest("Unknown stock action");
    }

    await product.save();

    await StockMovement.create({
        productId: product._id,
        productName: product.name,
        type: movementType === "in" ? "in" : movementType === "adjust" ? "adjust" : movementType,
        quantity: action === "in" ? quantity : action === "adjust" ? quantity : -quantity,
        size,
        color,
        reason: reason || action,
        actorType: "stockAdmin",
        actorId: req.stockAdmin._id,
        actorName: req.stockAdmin.name,
    });

    if (action === "offline_sale") {
        const price = req.body.price ?? product.price;
        await OfflineSale.create({
            productId: product._id,
            productName: product.name,
            quantity,
            price,
            total: price * quantity,
            color,
            size,
            customerName: req.body.customerName,
            customerPhone: req.body.customerPhone,
            paymentMode: req.body.paymentMode || "Cash",
            addedBy: req.stockAdmin._id,
            notes: reason || "Offline sale",
        });
    }

    res.json(product);
});

// @route GET /api/admin-main/products/:id/movements
export const getStockMovements = asyncHandler(async (req, res) => {
    const movements = await StockMovement.find({ productId: req.params.id })
        .sort({ createdAt: -1 })
        .limit(100);
    res.json(movements);
});

/* -------------------------------- offline sales ------------------------------- */

// @route GET /api/admin-main/sales
export const getOfflineSales = asyncHandler(async (req, res) => {
    const { from, to, keyword, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (from || to) {
        filter.date = {};
        if (from) filter.date.$gte = new Date(from);
        if (to) filter.date.$lte = new Date(`${to}T23:59:59.999Z`);
    }
    if (keyword) {
        const rx = new RegExp(String(keyword).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        filter.$or = [{ productName: rx }, { customerName: rx }, { customerPhone: rx }];
    }

    const [sales, total, totals] = await Promise.all([
        OfflineSale.find(filter)
            .populate("productId", "name images")
            .populate("addedBy", "name")
            .sort({ date: -1 })
            .skip((page - 1) * limit)
            .limit(limit),
        OfflineSale.countDocuments(filter),
        OfflineSale.aggregate([
            { $match: filter },
            { $group: { _id: null, revenue: { $sum: "$total" }, units: { $sum: "$quantity" } } },
        ]),
    ]);

    res.json({
        sales,
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
        revenue: totals[0]?.revenue || 0,
        units: totals[0]?.units || 0,
    });
});

/**
 * Records an offline sale and takes the stock off the shelf in one step.
 * @route POST /api/admin-main/sales
 */
export const createOfflineSale = asyncHandler(async (req, res) => {
    const { productId, quantity, size, color, price, customerName, customerPhone, paymentMode, notes } =
        req.body;

    const product = await Product.findById(productId);
    if (!product) throw ApiError.notFound("Product not found");

    const variant = product.variants.find((v) => v.color === color);
    const sizeObj = variant?.sizes.find((s) => s.size === size);
    if (!sizeObj) throw ApiError.badRequest(`${product.name} has no ${color} / ${size}`);
    if ((sizeObj.stock || 0) < quantity) {
        throw ApiError.badRequest(`Only ${sizeObj.stock} left in ${color} / ${size}`);
    }

    sizeObj.stock -= quantity;
    product.offlineSales = (product.offlineSales || 0) + quantity;
    await product.save();

    const unitPrice = price ?? Math.round(product.price * (1 - (product.discount || 0) / 100));
    const sale = await OfflineSale.create({
        productId: product._id,
        productName: product.name,
        quantity,
        price: unitPrice,
        total: unitPrice * quantity,
        size,
        color,
        customerName,
        customerPhone,
        paymentMode: paymentMode || "Cash",
        addedBy: req.stockAdmin._id,
        notes,
    });

    await StockMovement.create({
        productId: product._id,
        productName: product.name,
        type: "offline-sale",
        quantity: -quantity,
        size,
        color,
        reason: "Counter sale",
        actorType: "stockAdmin",
        actorId: req.stockAdmin._id,
        actorName: req.stockAdmin.name,
    });

    res.status(201).json({ sale, product });
});

// @route DELETE /api/admin-main/sales/:id
export const deleteOfflineSale = asyncHandler(async (req, res) => {
    const sale = await OfflineSale.findById(req.params.id);
    if (!sale) throw ApiError.notFound("Sale not found");

    // Reverse the sale: stock goes back, counters come down.
    const product = await Product.findById(sale.productId);
    if (product) {
        const sizeObj = product.variants
            .find((v) => v.color === sale.color)
            ?.sizes.find((s) => s.size === sale.size);
        if (sizeObj) sizeObj.stock += sale.quantity;
        product.offlineSales = Math.max(0, (product.offlineSales || 0) - sale.quantity);
        await product.save();
    }

    await sale.deleteOne();
    await StockMovement.create({
        productId: sale.productId,
        productName: sale.productName,
        type: "return",
        quantity: sale.quantity,
        size: sale.size,
        color: sale.color,
        reason: "Offline sale deleted",
        actorType: "stockAdmin",
        actorId: req.stockAdmin._id,
        actorName: req.stockAdmin.name,
    });

    res.json({ message: "Sale removed", _id: req.params.id });
});

/* --------------------------------- employees --------------------------------- */

export const getEmployees = asyncHandler(async (req, res) => {
    const { keyword, status } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (keyword) {
        const rx = new RegExp(String(keyword).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        filter.$or = [{ name: rx }, { email: rx }, { role: rx }, { phone: rx }];
    }
    res.json(await Employee.find(filter).populate("department").sort({ createdAt: -1 }));
});

export const createEmployee = asyncHandler(async (req, res) => {
    const employee = await Employee.create(req.body);
    await employee.populate("department");
    res.status(201).json(employee);
});

export const updateEmployee = asyncHandler(async (req, res) => {
    const employee = await Employee.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
    }).populate("department");
    if (!employee) throw ApiError.notFound("Employee not found");
    res.json(employee);
});

export const deleteEmployee = asyncHandler(async (req, res) => {
    const employee = await Employee.findByIdAndDelete(req.params.id);
    if (!employee) throw ApiError.notFound("Employee not found");
    res.json({ message: "Employee removed", _id: req.params.id });
});

export const getDepartments = asyncHandler(async (req, res) => {
    res.json(await Department.find({ isActive: true }).sort({ name: 1 }));
});

export const createDepartment = asyncHandler(async (req, res) => {
    res.status(201).json(await Department.create(req.body));
});

/* ---------------------------------- expenses --------------------------------- */

export const getExpenses = asyncHandler(async (req, res) => {
    const { from, to, category, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (category) filter.category = category;
    if (from || to) {
        filter.date = {};
        if (from) filter.date.$gte = new Date(from);
        if (to) filter.date.$lte = new Date(`${to}T23:59:59.999Z`);
    }

    const [expenses, total, totals] = await Promise.all([
        Expense.find(filter)
            .populate("addedBy", "name")
            .sort({ date: -1 })
            .skip((page - 1) * limit)
            .limit(limit),
        Expense.countDocuments(filter),
        Expense.aggregate([{ $match: filter }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
    ]);

    res.json({
        expenses,
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
        amount: totals[0]?.total || 0,
    });
});

export const createExpense = asyncHandler(async (req, res) => {
    const expense = await Expense.create({ ...req.body, addedBy: req.stockAdmin._id });
    await expense.populate("addedBy", "name");
    res.status(201).json(expense);
});

export const updateExpense = asyncHandler(async (req, res) => {
    const expense = await Expense.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
    }).populate("addedBy", "name");
    if (!expense) throw ApiError.notFound("Expense not found");
    res.json(expense);
});

export const deleteExpense = asyncHandler(async (req, res) => {
    const expense = await Expense.findByIdAndDelete(req.params.id);
    if (!expense) throw ApiError.notFound("Expense not found");
    res.json({ message: "Expense removed", _id: req.params.id });
});

/* ----------------------------- search + uploads ------------------------------ */

export const globalSearch = asyncHandler(async (req, res) => {
    const { q } = req.query;
    if (!q || q.length < 2) return res.json({ products: [], employees: [] });

    const rx = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

    const [products, employees] = await Promise.all([
        Product.find({
            $or: [{ name: rx }, { category: rx }, { sku: rx }, { "variants.color": rx }],
        })
            .select("name images price availableStock category")
            .limit(20),
        Employee.find({ $or: [{ name: rx }, { email: rx }, { role: rx }] })
            .populate("department")
            .limit(10),
    ]);

    res.json({ products, employees });
});

export const getStockUploadSignature = asyncHandler(async (req, res) => {
    res.json(createUploadSignature({ folder: req.body?.folder }));
});

/** Report: offline sales vs expenses over a date range. */
export const getReports = asyncHandler(async (req, res) => {
    const { from, to } = req.query;
    const match = {};
    if (from || to) {
        match.date = {};
        if (from) match.date.$gte = new Date(from);
        if (to) match.date.$lte = new Date(`${to}T23:59:59.999Z`);
    }

    const [sales, expenses, byCategory, byDay] = await Promise.all([
        OfflineSale.aggregate([
            { $match: match },
            { $group: { _id: null, revenue: { $sum: "$total" }, units: { $sum: "$quantity" }, count: { $sum: 1 } } },
        ]),
        Expense.aggregate([{ $match: match }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
        Expense.aggregate([
            { $match: match },
            { $group: { _id: "$category", value: { $sum: "$amount" } } },
            { $project: { _id: 0, name: "$_id", value: 1 } },
            { $sort: { value: -1 } },
        ]),
        OfflineSale.aggregate([
            { $match: match },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
                    revenue: { $sum: "$total" },
                    units: { $sum: "$quantity" },
                },
            },
            { $sort: { _id: 1 } },
        ]),
    ]);

    const revenue = sales[0]?.revenue || 0;
    const expenseTotal = expenses[0]?.total || 0;

    res.json({
        revenue,
        units: sales[0]?.units || 0,
        saleCount: sales[0]?.count || 0,
        expenses: expenseTotal,
        profit: revenue - expenseTotal,
        expenseByCategory: byCategory,
        series: byDay.map((d) => ({ name: d._id, revenue: d.revenue, units: d.units })),
    });
});
