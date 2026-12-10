import mongoose from "mongoose";

/** Audit log for every stock change, so stock can always be explained. */
const stockMovementSchema = new mongoose.Schema(
    {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
        productName: { type: String },
        type: {
            type: String,
            enum: ["in", "out", "adjust", "damage", "online-sale", "offline-sale", "return"],
            required: true,
            index: true,
        },
        quantity: { type: Number, required: true },
        size: { type: String },
        color: { type: String },
        reason: { type: String },
        actorType: { type: String, enum: ["admin", "stockAdmin", "system"], default: "system" },
        actorId: { type: mongoose.Schema.Types.ObjectId },
        actorName: { type: String },
        orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
    },
    { timestamps: true }
);

export default mongoose.model("StockMovement", stockMovementSchema);
