import mongoose from "mongoose";

const offlineSaleSchema = new mongoose.Schema(
    {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
        productName: { type: String, required: true },
        quantity: { type: Number, required: true, min: 1 },
        price: { type: Number, required: true, min: 0 },
        total: { type: Number, required: true, min: 0 },
        color: { type: String },
        size: { type: String },
        customerName: { type: String, trim: true },
        customerPhone: { type: String, trim: true },
        paymentMode: { type: String, enum: ["Cash", "UPI", "Card", "Other"], default: "Cash" },
        date: { type: Date, default: Date.now, index: true },
        addedBy: { type: mongoose.Schema.Types.ObjectId, ref: "StockAdmin", required: true },
        notes: { type: String },
    },
    { timestamps: true }
);

export default mongoose.model("OfflineSale", offlineSaleSchema);
