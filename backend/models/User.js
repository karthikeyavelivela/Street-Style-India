import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const addressSchema = new mongoose.Schema(
    {
        label: { type: String, trim: true, default: "Home" },
        fullName: { type: String, required: true, trim: true },
        phone: { type: String, required: true, trim: true },
        addressLine1: { type: String, required: true, trim: true },
        addressLine2: { type: String, trim: true, default: "" },
        city: { type: String, required: true, trim: true },
        state: { type: String, required: true, trim: true },
        pincode: { type: String, required: true, trim: true },
        country: { type: String, default: "India", trim: true },
        isDefault: { type: Boolean, default: false },
    },
    { timestamps: true }
);

const userSchema = new mongoose.Schema(
    {
        customerId: { type: Number, unique: true, sparse: true, index: true },
        name: { type: String, required: true, trim: true },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        password: { type: String, required: true, select: false },
        phone: { type: String, trim: true },
        addresses: { type: [addressSchema], default: [] },
        role: { type: String, enum: ["user", "admin"], default: "user", index: true },
        isBlocked: { type: Boolean, default: false },
        wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
        /** Bumped on password change / "sign out everywhere": invalidates refresh tokens. */
        tokenVersion: { type: Number, default: 0 },
        resetTokenHash: { type: String, select: false },
        resetTokenExpires: { type: Date, select: false },
        lastLoginAt: { type: Date },
    },
    { timestamps: true }
);

userSchema.pre("save", async function hashPassword() {
    if (!this.isModified("password")) return;
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = function matchPassword(entered) {
    if (!this.password) return false;
    return bcrypt.compare(entered, this.password);
};

/** Only one default address at a time. */
userSchema.methods.setDefaultAddress = function setDefaultAddress(addressId) {
    this.addresses.forEach((a) => {
        a.isDefault = String(a._id) === String(addressId);
    });
};

export default mongoose.model("User", userSchema);
