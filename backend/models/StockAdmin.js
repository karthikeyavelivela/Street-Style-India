import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const stockAdminSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        username: { type: String, required: true, unique: true, lowercase: true, trim: true },
        /** 6-digit PIN, stored hashed. */
        pin: { type: String, required: true, select: false },
        isActive: { type: Boolean, default: true },
        lastLogin: { type: Date },
        failedAttempts: { type: Number, default: 0 },
        lockedUntil: { type: Date },
    },
    { timestamps: true }
);

stockAdminSchema.pre("save", async function hashPin() {
    if (!this.isModified("pin")) return;
    if (!/^\d{6}$/.test(this.pin)) {
        throw new Error("PIN must be exactly 6 digits");
    }
    const salt = await bcrypt.genSalt(10);
    this.pin = await bcrypt.hash(this.pin, salt);
});

stockAdminSchema.methods.matchPin = function matchPin(entered) {
    if (!this.pin) return false;
    return bcrypt.compare(entered, this.pin);
};

stockAdminSchema.methods.isLocked = function isLocked() {
    return Boolean(this.lockedUntil && this.lockedUntil > new Date());
};

export default mongoose.model("StockAdmin", stockAdminSchema);
