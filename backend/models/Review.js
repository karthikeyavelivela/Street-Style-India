import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
    {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
        name: { type: String, required: true },
        rating: { type: Number, required: true, min: 1, max: 5 },
        title: { type: String, trim: true, maxlength: 120 },
        comment: { type: String, required: true, trim: true, maxlength: 2000 },
        verifiedPurchase: { type: Boolean, default: false },
        status: { type: String, enum: ["published", "hidden"], default: "published", index: true },
    },
    { timestamps: true }
);

/** One review per customer per product. */
reviewSchema.index({ productId: 1, userId: 1 }, { unique: true });

export default mongoose.model("Review", reviewSchema);
