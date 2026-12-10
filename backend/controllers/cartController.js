import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import env from "../config/env.js";
import { unitPriceOf } from "../utils/pricing.js";

const stockFor = (product, color, size) =>
    product?.variants?.find((v) => v.color === color)?.sizes?.find((s) => s.size === size)?.stock ?? 0;

/** Builds the cart response with live prices and stock, computed server-side. */
const buildCart = async (cartDoc) => {
    const cart = cartDoc || { items: [] };
    const ids = cart.items.map((i) => i.productId);
    const products = await Product.find({ _id: { $in: ids } });
    const byId = new Map(products.map((p) => [String(p._id), p]));

    const items = [];
    const removed = [];

    for (const item of cart.items) {
        const product = byId.get(String(item.productId));
        if (!product || !product.isActive) {
            removed.push(String(item._id));
            continue;
        }
        const stock = stockFor(product, item.color, item.size);
        const price = unitPriceOf(product);
        items.push({
            _id: item._id,
            productId: product._id,
            slug: product.slug,
            name: product.name,
            price,
            mrp: product.price,
            discount: product.discount,
            image:
                product.variants?.find((v) => v.color === item.color)?.images?.[0] ||
                product.images?.[0] ||
                "",
            size: item.size,
            color: item.color,
            quantity: item.quantity,
            stock,
            inStock: stock >= item.quantity,
            lineTotal: price * item.quantity,
        });
    }

    const itemsTotal = items.reduce((sum, i) => (i.inStock ? sum + i.lineTotal : sum), 0);
    const mrpTotal = items.reduce((sum, i) => sum + (i.mrp || 0) * i.quantity, 0);
    const shippingFee = itemsTotal === 0 || itemsTotal >= env.FREE_SHIPPING_THRESHOLD ? 0 : env.SHIPPING_FEE;

    return {
        items,
        removedItemIds: removed,
        summary: {
            itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
            itemsTotal,
            discountTotal: Math.max(0, mrpTotal - itemsTotal),
            shippingFee,
            total: itemsTotal + shippingFee,
            freeShippingThreshold: env.FREE_SHIPPING_THRESHOLD,
            amountToFreeShipping: Math.max(0, env.FREE_SHIPPING_THRESHOLD - itemsTotal),
        },
    };
};

const getOrCreateCart = async (userId) => {
    let cart = await Cart.findOne({ userId });
    if (!cart) cart = await Cart.create({ userId, items: [] });
    return cart;
};

/** Drops items whose product disappeared, so stale carts self-heal. */
const pruneRemoved = async (cart, removedItemIds) => {
    if (!removedItemIds.length) return;
    cart.items = cart.items.filter((i) => !removedItemIds.includes(String(i._id)));
    await cart.save();
};

// @route GET /api/cart
export const getCart = asyncHandler(async (req, res) => {
    const cart = await getOrCreateCart(req.user._id);
    const payload = await buildCart(cart);
    await pruneRemoved(cart, payload.removedItemIds);
    res.json(payload);
});

// @route POST /api/cart
export const addToCart = asyncHandler(async (req, res) => {
    const { productId, quantity, size, color } = req.body;

    const product = await Product.findById(productId);
    if (!product || !product.isActive) throw ApiError.notFound("Product not found");

    const stock = stockFor(product, color, size);
    if (stock <= 0) throw ApiError.badRequest(`${product.name} (${color} / ${size}) is out of stock`);

    const cart = await getOrCreateCart(req.user._id);
    const existing = cart.items.find(
        (i) => String(i.productId) === String(productId) && i.size === size && i.color === color
    );

    const wanted = (existing?.quantity || 0) + quantity;
    if (wanted > stock) throw ApiError.badRequest(`Only ${stock} left in ${color} / ${size}`);
    if (wanted > 10) throw ApiError.badRequest("Maximum 10 pieces per item");

    if (existing) existing.quantity = wanted;
    else cart.items.push({ productId, quantity, size, color });

    await cart.save();
    res.status(201).json(await buildCart(cart));
});

// @route PUT /api/cart/:itemId
export const updateCartItem = asyncHandler(async (req, res) => {
    const { quantity } = req.body;
    const cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) throw ApiError.notFound("Cart not found");

    const item = cart.items.id(req.params.itemId);
    if (!item) throw ApiError.notFound("Item not found in your cart");

    const product = await Product.findById(item.productId);
    const stock = stockFor(product, item.color, item.size);
    if (quantity > stock) throw ApiError.badRequest(`Only ${stock} left in ${item.color} / ${item.size}`);

    item.quantity = quantity;
    await cart.save();
    res.json(await buildCart(cart));
});

// @route DELETE /api/cart/:itemId
export const removeFromCart = asyncHandler(async (req, res) => {
    const cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) throw ApiError.notFound("Cart not found");

    const before = cart.items.length;
    cart.items = cart.items.filter((i) => String(i._id) !== req.params.itemId);
    if (cart.items.length === before) throw ApiError.notFound("Item not found in your cart");

    await cart.save();
    res.json(await buildCart(cart));
});

// @route DELETE /api/cart
export const clearCart = asyncHandler(async (req, res) => {
    const cart = await getOrCreateCart(req.user._id);
    cart.items = [];
    await cart.save();
    res.json(await buildCart(cart));
});

// @desc  Merge the guest cart into the signed-in cart (called right after login)
// @route POST /api/cart/merge
export const mergeCart = asyncHandler(async (req, res) => {
    const { items = [] } = req.body;
    const cart = await getOrCreateCart(req.user._id);

    const products = await Product.find({
        _id: { $in: items.map((i) => i.productId) },
        isActive: true,
    });
    const byId = new Map(products.map((p) => [String(p._id), p]));

    for (const guestItem of items) {
        const product = byId.get(String(guestItem.productId));
        if (!product) continue;

        const stock = stockFor(product, guestItem.color, guestItem.size);
        if (stock <= 0) continue;

        const existing = cart.items.find(
            (i) =>
                String(i.productId) === String(guestItem.productId) &&
                i.size === guestItem.size &&
                i.color === guestItem.color
        );

        // Guest and account both had it: keep the larger quantity, capped by stock.
        const merged = Math.min(Math.max(existing?.quantity || 0, guestItem.quantity), stock, 10);
        if (existing) existing.quantity = merged;
        else cart.items.push({ ...guestItem, quantity: merged });
    }

    await cart.save();
    res.json(await buildCart(cart));
});
