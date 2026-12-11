import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import ImageManager from "./ImageManager";
import cn from "../../lib/cn";
import { SIZE_ORDER } from "../../lib/format";

const BLANK = {
    name: "",
    category: "",
    subCategory: "",
    price: "",
    compareAtPrice: "",
    discount: 0,
    description: "",
    sizeChart: "",
    images: [],
    variants: [],
    lowStockThreshold: 5,
    sku: "",
    isActive: true,
    featured: false,
    trending: false,
    tag: "",
    metaTitle: "",
    metaDescription: "",
};

const blankVariant = () => ({ color: "", colorHex: "#000000", images: [], sizes: [{ size: "M", stock: 0 }] });

/**
 * One product editor for both panels. The parent decides where it posts and
 * which signature endpoint the uploader uses.
 */
const ProductForm = ({ product, categories = [], signatureUrl, onSubmit, onCancel, saving, errors = {} }) => {
    const [form, setForm] = useState(() => ({
        ...BLANK,
        ...(product || {}),
        price: product?.price ?? "",
        compareAtPrice: product?.compareAtPrice ?? "",
        variants: product?.variants?.length ? product.variants.map((v) => ({ ...v })) : [blankVariant()],
        images: product?.images || [],
        tag: product?.tag || "",
    }));

    const set = (patch) => setForm((f) => ({ ...f, ...patch }));

    const setVariant = (index, patch) =>
        setForm((f) => ({
            ...f,
            variants: f.variants.map((v, i) => (i === index ? { ...v, ...patch } : v)),
        }));

    const totalStock = useMemo(
        () => form.variants.reduce((sum, v) => sum + v.sizes.reduce((s, row) => s + Number(row.stock || 0), 0), 0),
        [form.variants]
    );

    const submit = (event) => {
        event.preventDefault();

        const payload = {
            name: form.name.trim(),
            category: form.category.trim(),
            price: Number(form.price),
            discount: Number(form.discount) || 0,
            description: form.description.trim(),
            images: form.images,
            variants: form.variants
                .filter((v) => v.color.trim())
                .map((v) => ({
                    color: v.color.trim(),
                    colorHex: v.colorHex || undefined,
                    images: v.images || [],
                    sizes: v.sizes
                        .filter((row) => row.size)
                        .map((row) => ({ size: row.size, stock: Number(row.stock) || 0 })),
                })),
            isActive: form.isActive,
            featured: form.featured,
            trending: form.trending,
            lowStockThreshold: Number(form.lowStockThreshold) || 0,
        };

        if (form.subCategory?.trim()) payload.subCategory = form.subCategory.trim();
        if (form.compareAtPrice !== "" && form.compareAtPrice !== null) payload.compareAtPrice = Number(form.compareAtPrice);
        if (form.sizeChart?.trim()) payload.sizeChart = form.sizeChart.trim();
        if (form.sku?.trim()) payload.sku = form.sku.trim();
        if (form.tag) payload.tag = form.tag;
        if (form.metaTitle?.trim()) payload.metaTitle = form.metaTitle.trim();
        if (form.metaDescription?.trim()) payload.metaDescription = form.metaDescription.trim();

        onSubmit(payload);
    };

    return (
        <form onSubmit={submit} className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                    <label className="label" htmlFor="p-name">
                        Product name
                    </label>
                    <input
                        id="p-name"
                        className="field"
                        value={form.name}
                        onChange={(e) => set({ name: e.target.value })}
                        required
                    />
                    {errors.name && <p className="mt-1 text-xs text-primary">{errors.name}</p>}
                </div>

                <div>
                    <label className="label" htmlFor="p-category">
                        Category
                    </label>
                    <input
                        id="p-category"
                        className="field"
                        list="category-options"
                        value={form.category}
                        onChange={(e) => set({ category: e.target.value })}
                        required
                    />
                    <datalist id="category-options">
                        {categories.map((c) => (
                            <option key={c} value={c} />
                        ))}
                    </datalist>
                    {errors.category && <p className="mt-1 text-xs text-primary">{errors.category}</p>}
                </div>

                <div>
                    <label className="label" htmlFor="p-sub">
                        Sub-category <span className="font-normal normal-case text-muted">(optional)</span>
                    </label>
                    <input
                        id="p-sub"
                        className="field"
                        value={form.subCategory || ""}
                        onChange={(e) => set({ subCategory: e.target.value })}
                    />
                </div>

                <div>
                    <label className="label" htmlFor="p-price">
                        Price (₹)
                    </label>
                    <input
                        id="p-price"
                        className="field"
                        type="number"
                        min="1"
                        value={form.price}
                        onChange={(e) => set({ price: e.target.value })}
                        required
                    />
                    {errors.price && <p className="mt-1 text-xs text-primary">{errors.price}</p>}
                </div>

                <div>
                    <label className="label" htmlFor="p-discount">
                        Discount (%)
                    </label>
                    <input
                        id="p-discount"
                        className="field"
                        type="number"
                        min="0"
                        max="90"
                        value={form.discount}
                        onChange={(e) => set({ discount: e.target.value })}
                    />
                </div>

                <div>
                    <label className="label" htmlFor="p-compare">
                        Was-price (₹) <span className="font-normal normal-case text-muted">(optional)</span>
                    </label>
                    <input
                        id="p-compare"
                        className="field"
                        type="number"
                        min="0"
                        value={form.compareAtPrice}
                        onChange={(e) => set({ compareAtPrice: e.target.value })}
                    />
                </div>

                <div>
                    <label className="label" htmlFor="p-low">
                        Low-stock alert at
                    </label>
                    <input
                        id="p-low"
                        className="field"
                        type="number"
                        min="0"
                        value={form.lowStockThreshold}
                        onChange={(e) => set({ lowStockThreshold: e.target.value })}
                    />
                </div>

                <div className="sm:col-span-2">
                    <label className="label" htmlFor="p-desc">
                        Description
                    </label>
                    <textarea
                        id="p-desc"
                        className="field min-h-28"
                        value={form.description}
                        onChange={(e) => set({ description: e.target.value })}
                        required
                    />
                    {errors.description && <p className="mt-1 text-xs text-primary">{errors.description}</p>}
                </div>
            </div>

            <div>
                <p className="label">Gallery images</p>
                <ImageManager images={form.images} onChange={(images) => set({ images })} signatureUrl={signatureUrl} />
            </div>

            {/* Variants: colour, its own photos, and stock per size */}
            <div>
                <div className="flex items-center justify-between">
                    <p className="label mb-0">
                        Colours &amp; stock <span className="font-normal normal-case text-muted">({totalStock} in total)</span>
                    </p>
                    <button
                        type="button"
                        onClick={() => set({ variants: [...form.variants, blankVariant()] })}
                        className="btn-outline text-xs"
                    >
                        <Plus size={14} /> Colour
                    </button>
                </div>

                <div className="mt-2 space-y-3">
                    {form.variants.map((variant, vIndex) => (
                        <div key={vIndex} className="rounded-xl border border-line p-3">
                            <div className="flex flex-wrap items-end gap-3">
                                <div className="min-w-32 flex-1">
                                    <label className="label" htmlFor={`v-color-${vIndex}`}>
                                        Colour name
                                    </label>
                                    <input
                                        id={`v-color-${vIndex}`}
                                        className="field"
                                        value={variant.color}
                                        onChange={(e) => setVariant(vIndex, { color: e.target.value })}
                                        placeholder="Jet black"
                                    />
                                </div>
                                <div>
                                    <label className="label" htmlFor={`v-hex-${vIndex}`}>
                                        Swatch
                                    </label>
                                    <input
                                        id={`v-hex-${vIndex}`}
                                        type="color"
                                        className="h-11 w-16 rounded-lg border border-line bg-surface p-1"
                                        value={variant.colorHex || "#000000"}
                                        onChange={(e) => setVariant(vIndex, { colorHex: e.target.value })}
                                    />
                                </div>
                                {form.variants.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => set({ variants: form.variants.filter((_, i) => i !== vIndex) })}
                                        className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-primary-50 hover:text-primary"
                                        aria-label="Remove this colour"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                )}
                            </div>

                            <div className="mt-3">
                                <p className="label">Photos for this colour</p>
                                <ImageManager
                                    images={variant.images || []}
                                    onChange={(images) => setVariant(vIndex, { images })}
                                    signatureUrl={signatureUrl}
                                    max={8}
                                />
                            </div>

                            <div className="mt-3">
                                <div className="flex items-center justify-between">
                                    <p className="label mb-0">Stock per size</p>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setVariant(vIndex, { sizes: [...variant.sizes, { size: "", stock: 0 }] })
                                        }
                                        className="text-xs font-bold text-primary"
                                    >
                                        + Size
                                    </button>
                                </div>

                                <div className="mt-1.5 space-y-1.5">
                                    {variant.sizes.map((row, sIndex) => (
                                        <div key={sIndex} className="flex items-center gap-2">
                                            <input
                                                className="field w-24"
                                                list="size-options"
                                                value={row.size}
                                                onChange={(e) =>
                                                    setVariant(vIndex, {
                                                        sizes: variant.sizes.map((r, i) =>
                                                            i === sIndex ? { ...r, size: e.target.value.toUpperCase() } : r
                                                        ),
                                                    })
                                                }
                                                placeholder="Size"
                                            />
                                            <input
                                                className="field w-28"
                                                type="number"
                                                min="0"
                                                value={row.stock}
                                                onChange={(e) =>
                                                    setVariant(vIndex, {
                                                        sizes: variant.sizes.map((r, i) =>
                                                            i === sIndex ? { ...r, stock: e.target.value } : r
                                                        ),
                                                    })
                                                }
                                                placeholder="Stock"
                                            />
                                            {variant.sizes.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setVariant(vIndex, {
                                                            sizes: variant.sizes.filter((_, i) => i !== sIndex),
                                                        })
                                                    }
                                                    className="flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:text-primary"
                                                    aria-label="Remove this size"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                <datalist id="size-options">
                                    {SIZE_ORDER.map((s) => (
                                        <option key={s} value={s} />
                                    ))}
                                </datalist>
                            </div>
                        </div>
                    ))}
                </div>
                {errors.variants && <p className="mt-1 text-xs text-primary">{errors.variants}</p>}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <div>
                    <label className="label" htmlFor="p-tag">
                        Badge
                    </label>
                    <select id="p-tag" className="field" value={form.tag} onChange={(e) => set({ tag: e.target.value })}>
                        <option value="">None</option>
                        <option value="hot">Hot</option>
                        <option value="new">New</option>
                        <option value="sale">Sale</option>
                        <option value="others">Other</option>
                    </select>
                </div>
                <div>
                    <label className="label" htmlFor="p-sku">
                        SKU <span className="font-normal normal-case text-muted">(optional)</span>
                    </label>
                    <input id="p-sku" className="field" value={form.sku || ""} onChange={(e) => set({ sku: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                    <label className="label" htmlFor="p-chart">
                        Size chart <span className="font-normal normal-case text-muted">(optional, one size per line)</span>
                    </label>
                    <textarea
                        id="p-chart"
                        className="field min-h-20"
                        value={form.sizeChart || ""}
                        onChange={(e) => set({ sizeChart: e.target.value })}
                        placeholder={"S | 38 | 27\nM | 40 | 28"}
                    />
                </div>
            </div>

            <div className="flex flex-wrap gap-4">
                {[
                    { key: "isActive", label: "Published on the store" },
                    { key: "featured", label: "Featured" },
                    { key: "trending", label: "Trending" },
                ].map(({ key, label }) => (
                    <label key={key} className="flex items-center gap-2 text-sm font-semibold">
                        <input
                            type="checkbox"
                            className="h-4 w-4 accent-[var(--color-primary)]"
                            checked={Boolean(form[key])}
                            onChange={(e) => set({ [key]: e.target.checked })}
                        />
                        {label}
                    </label>
                ))}
            </div>

            <div className={cn("flex flex-col gap-2 border-t border-line pt-4 sm:flex-row")}>
                {onCancel && (
                    <button type="button" onClick={onCancel} className="btn-ghost">
                        Cancel
                    </button>
                )}
                <button type="submit" className="btn-primary sm:ml-auto sm:min-w-40" disabled={saving}>
                    {saving ? "Saving…" : product ? "Save changes" : "Create product"}
                </button>
            </div>
        </form>
    );
};

export default ProductForm;
