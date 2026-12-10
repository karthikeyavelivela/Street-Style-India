import mongoose from "mongoose";

const slugify = (value) =>
    String(value)
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

const sizeSchema = new mongoose.Schema(
    {
        size: { type: String, required: true, trim: true, uppercase: true },
        stock: { type: Number, default: 0, min: 0 },
    },
    { _id: false }
);

const variantSchema = new mongoose.Schema(
    {
        color: { type: String, required: true, trim: true },
        colorHex: { type: String, trim: true },
        images: { type: [String], default: [] },
        sizes: { type: [sizeSchema], default: [] },
    },
    { _id: true }
);

const productSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true, index: "text" },
        slug: { type: String, unique: true, index: true },
        category: { type: String, required: true, trim: true, index: true },
        subCategory: { type: String, trim: true },
        price: { type: Number, required: true, min: 0, index: true },
        /** Optional strike-through price shown to customers. */
        compareAtPrice: { type: Number, min: 0 },
        discount: { type: Number, default: 0, min: 0, max: 90 },
        description: { type: String, required: true },
        sizeChart: { type: String, default: "" },
        images: { type: [String], default: [] },
        variants: { type: [variantSchema], default: [] },

        /** Variant stock is the source of truth. These are derived counters. */
        totalStock: { type: Number, default: 0, min: 0 },
        onlineSales: { type: Number, default: 0, min: 0 },
        offlineSales: { type: Number, default: 0, min: 0 },
        availableStock: { type: Number, default: 0 },
        lowStockThreshold: { type: Number, default: 5, min: 0 },

        sku: { type: String, unique: true, sparse: true, trim: true, uppercase: true },
        isActive: { type: Boolean, default: true, index: true },
        featured: { type: Boolean, default: false, index: true },
        trending: { type: Boolean, default: false, index: true },
        tag: { type: String, enum: ["hot", "new", "sale", "others"], default: "others" },
        tagColor: { type: String, default: "#DC143C" },

        ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
        ratingCount: { type: Number, default: 0, min: 0 },
        metaTitle: { type: String, trim: true },
        metaDescription: { type: String, trim: true },
    },
    { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

productSchema.index({ name: "text", description: "text", category: "text" });

productSchema.virtual("finalPrice").get(function finalPrice() {
    const discount = this.discount || 0;
    return Math.round(this.price * (1 - discount / 100));
});

productSchema.virtual("inStock").get(function inStock() {
    return (this.availableStock || 0) > 0;
});

/** Recomputes totalStock/availableStock from variant stock before every save. */
productSchema.methods.recalculateStock = function recalculateStock() {
    if (this.variants?.length) {
        this.totalStock = this.variants.reduce(
            (sum, v) => sum + (v.sizes || []).reduce((s, sz) => s + (sz.stock || 0), 0),
            0
        );
    }
    this.availableStock = Math.max(0, this.totalStock || 0);
    return this;
};

productSchema.pre("save", async function beforeSave() {
    if (!this.slug || this.isModified("name")) {
        const base = slugify(this.name);
        this.slug = `${base}-${String(this._id).slice(-6)}`;
    }
    this.recalculateStock();
});

export { slugify };
export default mongoose.model("Product", productSchema);
