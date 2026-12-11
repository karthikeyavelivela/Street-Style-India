import Cart from "../models/Cart.js";
import Order, { STATUS_TRANSITIONS } from "../models/Order.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import env from "../config/env.js";
import { priceOrder } from "../utils/pricing.js";
import { decrementStockForItems, restoreStockForItems } from "../utils/stock.js";
import {
    createRazorpayOrder,
    verifyPaymentSignature,
    verifyWebhookSignature,
} from "../utils/razorpay.js";

const nextOrderNumber = async () => {
    const last = await Order.findOne().sort({ orderNumber: -1 }).select("orderNumber").lean();
    return (last?.orderNumber || 1000) + 1;
};

const resolveAddress = async (user, body) => {
    if (body.addressId) {
        const saved = user.addresses.id(body.addressId);
        if (!saved) throw ApiError.badRequest("That saved address no longer exists");
        return {
            fullName: saved.fullName,
            phone: saved.phone,
            addressLine1: saved.addressLine1,
            addressLine2: saved.addressLine2 || "",
            city: saved.city,
            state: saved.state,
            pincode: saved.pincode,
            country: saved.country || "India",
        };
    }
    if (!body.shippingAddress) throw ApiError.badRequest("A delivery address is required");
    return body.shippingAddress;
};

/**
 * Creates an order. The browser sends only item ids/sizes/colours/quantities —
 * every price, fee and total is read from the DB here.
 *
 * COD      -> order is confirmed immediately and stock comes off the shelf.
 * Razorpay -> order is saved as Pending with a Razorpay order id; stock is only
 *             taken once the payment signature verifies.
 */
export const createOrder = asyncHandler(async (req, res) => {
    const { paymentMethod = "COD", useCart = true, items: bodyItems } = req.body;

    const user = await User.findById(req.user._id);
    const cart = useCart ? await Cart.findOne({ userId: user._id }) : null;

    const sourceItems = useCart
        ? (cart?.items || []).map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
              size: i.size,
              color: i.color,
          }))
        : bodyItems || [];

    if (!sourceItems.length) throw ApiError.badRequest("Your cart is empty");
    if (paymentMethod === "Razorpay" && !env.razorpayEnabled) {
        throw ApiError.badRequest("Online payment is unavailable right now. Please choose Cash on Delivery.");
    }

    const priced = await priceOrder(sourceItems, { paymentMethod });
    const shippingAddress = await resolveAddress(user, req.body);

    const order = new Order({
        orderNumber: await nextOrderNumber(),
        userId: user._id,
        items: priced.items,
        shippingAddress,
        paymentMethod,
        paymentStatus: "Pending",
        itemsTotal: priced.itemsTotal,
        discountTotal: priced.discountTotal,
        shippingFee: priced.shippingFee,
        codFee: priced.codFee,
        totalAmount: priced.totalAmount,
        status: "Placed",
        statusHistory: [{ status: "Placed", by: "customer", note: "Order placed" }],
    });

    if (paymentMethod === "COD") {
        await decrementStockForItems(order.items, {
            orderId: order._id,
            actor: { type: "system", name: "COD order" },
        });
        order.stockApplied = true;
        await order.save();
        if (cart) {
            cart.items = [];
            await cart.save();
        }
        return res.status(201).json({ order });
    }

    const rzpOrder = await createRazorpayOrder({
        amount: priced.totalAmount,
        receipt: order.orderNumber,
        notes: { orderNumber: String(order.orderNumber), userId: String(user._id) },
    });
    order.razorpay = { orderId: rzpOrder.id };
    await order.save();

    res.status(201).json({
        order,
        razorpay: {
            keyId: env.RAZORPAY_KEY_ID,
            orderId: rzpOrder.id,
            amount: rzpOrder.amount,
            currency: rzpOrder.currency,
        },
    });
});

// @desc  Verify a Razorpay payment and confirm the order
// @route POST /api/orders/:id/verify-payment
export const verifyPayment = asyncHandler(async (req, res) => {
    const { razorpayOrderId, razorpayPaymentId, signature } = req.body;

    const order = await Order.findById(req.params.id);
    if (!order) throw ApiError.notFound("Order not found");
    if (String(order.userId) !== String(req.user._id)) throw ApiError.forbidden("Not your order");
    if (order.razorpay?.orderId !== razorpayOrderId) throw ApiError.badRequest("Payment does not match this order");

    if (order.paymentStatus === "Paid") return res.json({ order, alreadyPaid: true });

    const ok = verifyPaymentSignature({ razorpayOrderId, razorpayPaymentId, signature });
    if (!ok) {
        order.paymentStatus = "Failed";
        order.statusHistory.push({ status: order.status, by: "system", note: "Payment signature invalid" });
        await order.save();
        throw ApiError.badRequest("We could not verify that payment. You have not been charged twice — contact us if money was deducted.");
    }

    if (!order.stockApplied) {
        await decrementStockForItems(order.items, {
            orderId: order._id,
            actor: { type: "system", name: "Razorpay order" },
        });
        order.stockApplied = true;
    }

    order.paymentStatus = "Paid";
    order.razorpay.paymentId = razorpayPaymentId;
    order.razorpay.signature = signature;
    order.statusHistory.push({ status: order.status, by: "system", note: "Payment received" });
    await order.save();

    await Cart.findOneAndUpdate({ userId: req.user._id }, { $set: { items: [] } });

    res.json({ order });
});

/**
 * Razorpay webhook. Mounted with a raw body parser so the HMAC can be checked
 * against the exact bytes Razorpay signed. Idempotent.
 * @route POST /api/orders/razorpay-webhook
 */
export const razorpayWebhook = asyncHandler(async (req, res) => {
    const signature = req.headers["x-razorpay-signature"];
    const raw = req.body instanceof Buffer ? req.body : Buffer.from(JSON.stringify(req.body));

    if (!verifyWebhookSignature(raw, signature)) {
        return res.status(400).json({ message: "Invalid webhook signature" });
    }

    const event = JSON.parse(raw.toString("utf8"));
    const entity = event?.payload?.payment?.entity;
    const rzpOrderId = entity?.order_id;
    if (!rzpOrderId) return res.json({ received: true });

    const order = await Order.findOne({ "razorpay.orderId": rzpOrderId });
    if (!order) return res.json({ received: true, matched: false });

    if (event.event === "payment.captured" || event.event === "order.paid") {
        if (order.paymentStatus !== "Paid") {
            if (!order.stockApplied) {
                await decrementStockForItems(order.items, {
                    orderId: order._id,
                    actor: { type: "system", name: "Razorpay webhook" },
                }).catch(() => {});
                order.stockApplied = true;
            }
            order.paymentStatus = "Paid";
            order.razorpay.paymentId = entity.id;
            order.statusHistory.push({ status: order.status, by: "system", note: "Payment confirmed by webhook" });
            await order.save();
            await Cart.findOneAndUpdate({ userId: order.userId }, { $set: { items: [] } });
        }
    } else if (event.event === "payment.failed") {
        if (order.paymentStatus === "Pending") {
            order.paymentStatus = "Failed";
            order.statusHistory.push({ status: order.status, by: "system", note: "Payment failed" });
            await order.save();
        }
    }

    res.json({ received: true });
});

// @route GET /api/orders/my
export const getMyOrders = asyncHandler(async (req, res) => {
    const { page = 1, limit = 10 } = req.query;
    const filter = { userId: req.user._id };

    const [orders, total] = await Promise.all([
        Order.find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit),
        Order.countDocuments(filter),
    ]);

    res.json({ orders, page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) });
});

// @route GET /api/orders/:id
export const getOrderById = asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id).populate("userId", "name email phone customerId");
    if (!order) throw ApiError.notFound("Order not found");

    const ownerId = order.userId?._id || order.userId;
    const isOwner = String(ownerId) === String(req.user._id);
    if (!isOwner && req.user.role !== "admin") throw ApiError.forbidden("Not your order");

    res.json(order);
});

/* --------------------------------- admin ------------------------------------- */

// @route GET /api/orders
export const getAllOrders = asyncHandler(async (req, res) => {
    const { status, paymentStatus, from, to, keyword, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (from || to) {
        filter.createdAt = {};
        if (from) filter.createdAt.$gte = new Date(from);
        if (to) filter.createdAt.$lte = new Date(`${to}T23:59:59.999Z`);
    }
    if (keyword) {
        const num = Number(keyword);
        const rx = new RegExp(String(keyword).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        filter.$or = [
            ...(Number.isFinite(num) ? [{ orderNumber: num }] : []),
            { "shippingAddress.fullName": rx },
            { "shippingAddress.phone": rx },
            { "shippingAddress.pincode": rx },
        ];
    }

    const [orders, total, totals] = await Promise.all([
        Order.find(filter)
            .populate("userId", "name email phone customerId")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit),
        Order.countDocuments(filter),
        Order.aggregate([
            { $match: filter },
            { $group: { _id: null, revenue: { $sum: "$totalAmount" }, count: { $sum: 1 } } },
        ]),
    ]);

    res.json({
        orders,
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
        revenue: totals[0]?.revenue || 0,
    });
});

// @route PUT /api/orders/:id/status
export const updateOrderStatus = asyncHandler(async (req, res) => {
    const { status, note } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) throw ApiError.notFound("Order not found");

    if (order.status === status) return res.json(order);

    const allowed = STATUS_TRANSITIONS[order.status] || [];
    if (!allowed.includes(status)) {
        throw ApiError.badRequest(
            `An order that is ${order.status} cannot move to ${status}. Allowed: ${allowed.join(", ") || "none"}.`
        );
    }

    // Stock goes back on the shelf when an order is cancelled or returned.
    if ((status === "Cancelled" || status === "Returned") && order.stockApplied && !order.stockRestored) {
        await restoreStockForItems(order.items, {
            orderId: order._id,
            actor: { type: "admin", id: req.user._id, name: req.user.name },
            reason: status.toLowerCase(),
        });
        order.stockRestored = true;
    }

    if (status === "Delivered") {
        order.deliveredAt = new Date();
        if (order.paymentMethod === "COD" && order.paymentStatus === "Pending") {
            order.paymentStatus = "Paid";
        }
    }
    if (status === "Returned" && order.paymentStatus === "Paid") order.paymentStatus = "Refunded";

    order.status = status;
    order.statusHistory.push({ status, by: "admin", note: note || `Marked ${status}` });
    await order.save();

    res.json(order);
});

// @route PUT /api/orders/:id/payment
export const updatePaymentStatus = asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id);
    if (!order) throw ApiError.notFound("Order not found");

    order.paymentStatus = req.body.paymentStatus;
    order.statusHistory.push({
        status: order.status,
        by: "admin",
        note: `Payment marked ${req.body.paymentStatus}`,
    });
    await order.save();
    res.json(order);
});

/* ----------------------------- cancellations --------------------------------- */

// @route POST /api/orders/:id/cancel-request
export const requestCancellation = asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id);
    if (!order) throw ApiError.notFound("Order not found");
    if (String(order.userId) !== String(req.user._id)) throw ApiError.forbidden("Not your order");
    if (["Delivered", "Cancelled", "Returned"].includes(order.status)) {
        throw ApiError.badRequest("This order can no longer be cancelled");
    }
    if (order.cancellationStatus === "Requested") {
        throw ApiError.badRequest("A cancellation request is already pending");
    }

    order.cancellationRequested = true;
    order.cancellationStatus = "Requested";
    order.cancellationReason = req.body.reason || "";
    order.statusHistory.push({ status: order.status, by: "customer", note: "Cancellation requested" });
    await order.save();

    res.json(order);
});

// @route PUT /api/orders/:id/cancel-response
export const respondCancellation = asyncHandler(async (req, res) => {
    const { decision } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) throw ApiError.notFound("Order not found");

    order.cancellationRequested = false;
    order.cancellationStatus = decision;

    if (decision === "Accepted") {
        if (order.stockApplied && !order.stockRestored) {
            await restoreStockForItems(order.items, {
                orderId: order._id,
                actor: { type: "admin", id: req.user._id, name: req.user.name },
                reason: "cancelled",
            });
            order.stockRestored = true;
        }
        order.status = "Cancelled";
        if (order.paymentStatus === "Paid") order.paymentStatus = "Refunded";
    }

    order.statusHistory.push({
        status: order.status,
        by: "admin",
        note: `Cancellation ${decision.toLowerCase()}`,
    });
    await order.save();

    res.json(order);
});

// @desc  Invoice payload for printing
// @route GET /api/orders/:id/invoice
export const getInvoice = asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id).populate("userId", "name email phone customerId");
    if (!order) throw ApiError.notFound("Order not found");

    const ownerId = order.userId?._id || order.userId;
    if (String(ownerId) !== String(req.user._id) && req.user.role !== "admin") {
        throw ApiError.forbidden("Not your order");
    }

    res.json({
        invoiceNumber: `SSI-${order.orderNumber}`,
        issuedAt: order.createdAt,
        seller: { name: "Street Style India", email: "support@streetstyleindia.in" },
        buyer: order.shippingAddress,
        items: order.items,
        itemsTotal: order.itemsTotal,
        discountTotal: order.discountTotal,
        shippingFee: order.shippingFee,
        codFee: order.codFee,
        totalAmount: order.totalAmount,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        status: order.status,
    });
});
