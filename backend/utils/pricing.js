import env from "../config/env.js";
import Product from "../models/Product.js";
import ApiError from "../utils/ApiError.js";

export const unitPriceOf = (product) => {
    const discount = product.discount || 0;
    return Math.round(product.price * (1 - discount / 100));
};

const stockFor = (product, color, size) => {
    const variant = product.variants?.find((v) => v.color === color);
    if (!variant) return null;
    const sizeObj = variant.sizes?.find((s) => s.size === size);
    if (!sizeObj) return null;
    return { variant, sizeObj, stock: sizeObj.stock || 0 };
};

/**
 * Resolves cart-shaped input against the DB and returns server-authoritative
 * prices and totals. Nothing about money ever comes from the browser.
 *
 * @param {{productId:string,quantity:number,size:string,color:string}[]} rawItems
 * @param {{paymentMethod?: 'COD'|'Razorpay', requireStock?: boolean}} options
 */
export const priceOrder = async (rawItems, { paymentMethod = "COD", requireStock = true } = {}) => {
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
        throw ApiError.badRequest("Your cart is empty");
    }

    const ids = [...new Set(rawItems.map((i) => String(i.productId)))];
    const products = await Product.find({ _id: { $in: ids } });
    const byId = new Map(products.map((p) => [String(p._id), p]));

    const items = [];
    let itemsTotal = 0;
    let mrpTotal = 0;

    for (const raw of rawItems) {
        const product = byId.get(String(raw.productId));
        if (!product) throw ApiError.badRequest("A product in your cart no longer exists");
        if (!product.isActive) throw ApiError.badRequest(`"${product.name}" is no longer available`);

        const found = stockFor(product, raw.color, raw.size);
        if (!found) {
            throw ApiError.badRequest(`"${product.name}" is not available in ${raw.color} / ${raw.size}`);
        }

        const quantity = Number(raw.quantity) || 1;
        if (requireStock && found.stock < quantity) {
            throw ApiError.badRequest(
                found.stock === 0
                    ? `"${product.name}" (${raw.color} / ${raw.size}) is out of stock`
                    : `Only ${found.stock} left of "${product.name}" (${raw.color} / ${raw.size})`
            );
        }

        const price = unitPriceOf(product);
        const lineTotal = price * quantity;
        itemsTotal += lineTotal;
        mrpTotal += (product.price || 0) * quantity;

        items.push({
            productId: product._id,
            name: product.name,
            slug: product.slug,
            price,
            mrp: product.price,
            quantity,
            size: raw.size,
            color: raw.color,
            image: product.variants?.find((v) => v.color === raw.color)?.images?.[0] || product.images?.[0] || "",
            lineTotal,
        });
    }

    const discountTotal = Math.max(0, mrpTotal - itemsTotal);
    const shippingFee = itemsTotal >= env.FREE_SHIPPING_THRESHOLD ? 0 : env.SHIPPING_FEE;
    const codFee = paymentMethod === "COD" ? env.COD_FEE : 0;
    const totalAmount = itemsTotal + shippingFee + codFee;

    return { items, itemsTotal, discountTotal, shippingFee, codFee, totalAmount, mrpTotal };
};

export default priceOrder;
