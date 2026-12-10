import mongoose from "mongoose";

export const ORDER_STATUSES = [
    "Placed",
    "Packed",
    "Shipped",
    "Delivered",
    "Cancelled",
    "Returned",
];

/** Allowed forward moves. Cancelled/Returned are terminal. */
export const STATUS_TRANSITIONS = {
    Placed: ["Packed", "Cancelled"],
    Packed: ["Shipped", "Cancelled"],
    Shipped: ["Delivered", "Returned"],
    Delivered: ["Returned"],
    Cancelled: [],
    Returned: [],
};

const orderItemSchema = new mongoose.Schema(
    {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
        name: { type: String, required: true },
        slug: { type: String },
        /** Unit price AFTER discount, resolved on the server from the DB. */
        price: { type: Number, required: true, min: 0 },
        mrp: { type: Number, min: 0 },
        quantity: { type: Number, required: true, min: 1 },
        size: { type: String, required: true },
        color: { type: String, required: true },
        image: { type: String },
        lineTotal: { type: Number, required: true, min: 0 },
    },
    { _id: false }
);

const orderSchema = new mongoose.Schema(
    {
        orderNumber: { type: Number, unique: true, index: true },
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        items: { type: [orderItemSchema], required: true },
        shippingAddress: {
            fullName: { type: String, required: true },
            phone: { type: String, required: true },
            addressLine1: { type: String, required: true },
            addressLine2: { type: String, default: "" },
            city: { type: String, required: true },
            state: { type: String, required: true },
            pincode: { type: String, required: true },
            country: { type: String, default: "India" },
        },

        paymentMethod: { type: String, enum: ["COD", "Razorpay"], default: "COD" },
        paymentStatus: {
            type: String,
            enum: ["Pending", "Paid", "Failed", "Refunded"],
            default: "Pending",
            index: true,
        },
        razorpay: {
            orderId: { type: String, index: true, sparse: true },
            paymentId: { type: String },
            signature: { type: String },
        },

        /** Every money field below is computed on the server. */
        itemsTotal: { type: Number, required: true, min: 0 },
        discountTotal: { type: Number, default: 0, min: 0 },
        shippingFee: { type: Number, default: 0, min: 0 },
        codFee: { type: Number, default: 0, min: 0 },
        totalAmount: { type: Number, required: true, min: 0 },

        status: { type: String, enum: ORDER_STATUSES, default: "Placed", index: true },
        statusHistory: [
            {
                status: { type: String, enum: ORDER_STATUSES },
                at: { type: Date, default: Date.now },
                note: { type: String },
                by: { type: String, enum: ["customer", "admin", "system"], default: "system" },
                _id: false,
            },
        ],

        /** Set once stock has been taken off the shelf, so we never double-decrement. */
        stockApplied: { type: Boolean, default: false },
        stockRestored: { type: Boolean, default: false },

        cancellationRequested: { type: Boolean, default: false },
        cancellationStatus: {
            type: String,
            enum: ["None", "Requested", "Accepted", "Rejected"],
            default: "None",
        },
        cancellationReason: { type: String },
        deliveredAt: { type: Date },
        notes: { type: String },
    },
    { timestamps: true }
);

orderSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model("Order", orderSchema);
