import Product from "../models/Product.js";
import StockMovement from "../models/StockMovement.js";
import ApiError from "../utils/ApiError.js";

/**
 * Takes stock off the shelf for a set of order items.
 *
 * Each decrement is a single conditional atomic update, so two customers
 * buying the last piece at the same time cannot both succeed. Works on a
 * standalone mongod as well as Atlas (no multi-document transaction needed).
 * If one line fails, everything already decremented is put back.
 */
export const decrementStockForItems = async (items, { orderId, actor } = {}) => {
    const applied = [];

    try {
        for (const item of items) {
            const result = await Product.findOneAndUpdate(
                {
                    _id: item.productId,
                    variants: {
                        $elemMatch: {
                            color: item.color,
                            sizes: { $elemMatch: { size: item.size, stock: { $gte: item.quantity } } },
                        },
                    },
                },
                {
                    $inc: {
                        "variants.$[v].sizes.$[s].stock": -item.quantity,
                        totalStock: -item.quantity,
                        availableStock: -item.quantity,
                        onlineSales: item.quantity,
                    },
                },
                {
                    arrayFilters: [{ "v.color": item.color }, { "s.size": item.size }],
                    new: true,
                }
            );

            if (!result) {
                throw ApiError.conflict(
                    `"${item.name}" (${item.color} / ${item.size}) just went out of stock. Please update your cart.`
                );
            }

            applied.push(item);
        }
    } catch (error) {
        await restoreStockForItems(applied, { orderId, actor, reason: "rollback" });
        throw error;
    }

    await StockMovement.insertMany(
        items.map((item) => ({
            productId: item.productId,
            productName: item.name,
            type: "online-sale",
            quantity: -item.quantity,
            size: item.size,
            color: item.color,
            reason: "Online order",
            actorType: actor?.type || "system",
            actorId: actor?.id,
            actorName: actor?.name,
            orderId,
        })),
        { ordered: false }
    ).catch(() => {});

    return true;
};

/** Puts stock back (cancellation, return, or rollback). */
export const restoreStockForItems = async (items, { orderId, actor, reason = "restock" } = {}) => {
    for (const item of items) {
        await Product.findOneAndUpdate(
            { _id: item.productId, "variants.color": item.color },
            {
                $inc: {
                    "variants.$[v].sizes.$[s].stock": item.quantity,
                    totalStock: item.quantity,
                    availableStock: item.quantity,
                    onlineSales: -item.quantity,
                },
            },
            { arrayFilters: [{ "v.color": item.color }, { "s.size": item.size }] }
        ).catch(() => {});
    }

    if (items.length) {
        await StockMovement.insertMany(
            items.map((item) => ({
                productId: item.productId,
                productName: item.name,
                type: "return",
                quantity: item.quantity,
                size: item.size,
                color: item.color,
                reason,
                actorType: actor?.type || "system",
                actorId: actor?.id,
                actorName: actor?.name,
                orderId,
            })),
            { ordered: false }
        ).catch(() => {});
    }

    return true;
};

export default decrementStockForItems;
