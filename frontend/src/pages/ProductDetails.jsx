import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Heart, Minus, Plus, RefreshCcw, Ruler, ShieldCheck, Truck } from "lucide-react";
import api from "../lib/api";
import cn from "../lib/cn";
import Seo from "../components/ui/Seo";
import Gallery from "../components/product/Gallery";
import SizeChart from "../components/product/SizeChart";
import Reviews from "../components/product/Reviews";
import ProductRail from "../components/home/ProductRail";
import Price from "../components/ui/Price";
import Rating from "../components/ui/Rating";
import EmptyState from "../components/ui/EmptyState";
import { ProductDetailSkeleton } from "../components/ui/Skeleton";
import { money, sortSizes, swatchFor } from "../lib/format";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useToast } from "../context/ToastContext";
import { PackageX } from "lucide-react";

const ProductDetails = () => {
    const { id } = useParams();
    const toast = useToast();
    const { addItem } = useCart();
    const { has, toggle } = useWishlist();

    const [product, setProduct] = useState(null);
    const [related, setRelated] = useState([]);
    const [loading, setLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [color, setColor] = useState(null);
    const [size, setSize] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [chartOpen, setChartOpen] = useState(false);
    const [adding, setAdding] = useState(false);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setNotFound(false);
        setSize(null);

        api.get(`/products/${id}`)
            .then(({ data }) => {
                if (cancelled) return;
                setProduct(data);
                setColor(data.variants?.[0]?.color || null);
            })
            .catch(() => !cancelled && setNotFound(true))
            .finally(() => !cancelled && setLoading(false));

        api.get(`/products/${id}/related`)
            .then(({ data }) => !cancelled && setRelated(data || []))
            .catch(() => {});

        return () => {
            cancelled = true;
        };
    }, [id]);

    const variant = useMemo(
        () => product?.variants?.find((v) => v.color === color) || product?.variants?.[0],
        [product, color]
    );

    const sizes = useMemo(() => sortSizes(variant?.sizes || []), [variant]);
    const selectedSize = sizes.find((s) => s.size === size);
    const stock = selectedSize?.stock ?? 0;

    const images = useMemo(() => {
        if (!product) return [];
        const variantImages = variant?.images?.length ? variant.images : [];
        return [...new Set([...variantImages, ...(product.images || [])])];
    }, [product, variant]);

    const price = product?.finalPrice ?? product?.price;
    const inStock = (product?.availableStock ?? 0) > 0;

    const handleAdd = async () => {
        if (!size) {
            toast.error("Please pick a size");
            return;
        }
        setAdding(true);
        const result = await addItem(product, { size, color, quantity });
        setAdding(false);
        if (result.ok) toast.success(`${product.name} added to your cart`);
        else toast.error(result.message || "Could not add that to your cart");
    };

    if (loading) return <ProductDetailSkeleton />;

    if (notFound || !product) {
        return (
            <>
                <Seo title="Product not found" noIndex />
                <EmptyState
                    icon={PackageX}
                    title="We could not find that product"
                    message="It may have sold out or been removed."
                    actionLabel="Browse the shop"
                    actionTo="/shop"
                />
            </>
        );
    }

    return (
        <>
            <Seo
                title={product.metaTitle || product.name}
                description={
                    product.metaDescription ||
                    `${product.name} — ${money(price)}. ${product.description?.slice(0, 120)}`
                }
                image={images[0]}
                type="product"
                product={{ ...product, finalPrice: price }}
            />

            <nav aria-label="Breadcrumb" className="shell px-4 pt-4 text-xs text-muted sm:px-6 lg:px-8">
                <ol className="flex flex-wrap items-center gap-1.5">
                    <li>
                        <Link to="/" className="hover:text-primary">Home</Link>
                    </li>
                    <li aria-hidden="true">/</li>
                    <li>
                        <Link to={`/shop?category=${encodeURIComponent(product.category)}`} className="hover:text-primary">
                            {product.category}
                        </Link>
                    </li>
                    <li aria-hidden="true">/</li>
                    <li className="truncate text-ink" aria-current="page">{product.name}</li>
                </ol>
            </nav>

            <div className="shell grid gap-6 px-4 py-5 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8 lg:py-8">
                <Gallery images={images} alt={product.name} />

                <div className="pb-28 lg:pb-0">
                    {product.tag && product.tag !== "others" && (
                        <p className="eyebrow">{product.tag === "sale" ? "On sale" : product.tag}</p>
                    )}
                    <h1 className="mt-1 font-display text-2xl leading-tight sm:text-3xl">{product.name}</h1>

                    <div className="mt-2 flex items-center gap-3">
                        <Rating value={product.ratingAverage} count={product.ratingCount} />
                    </div>

                    <Price
                        price={price}
                        mrp={product.price}
                        discount={product.discount}
                        size="lg"
                        className="mt-3"
                    />
                    <p className="mt-1 text-xs text-muted">Inclusive of all taxes</p>

                    {/* Colour */}
                    {product.variants?.length > 1 && (
                        <div className="mt-6">
                            <p className="label">
                                Colour: <span className="text-ink">{color}</span>
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {product.variants.map((v) => (
                                    <button
                                        key={v.color}
                                        type="button"
                                        onClick={() => {
                                            setColor(v.color);
                                            setSize(null);
                                        }}
                                        aria-pressed={color === v.color}
                                        aria-label={`Colour ${v.color}`}
                                        className={cn(
                                            "flex h-11 w-11 items-center justify-center rounded-full border-2 transition-colors",
                                            color === v.color ? "border-ink" : "border-line"
                                        )}
                                    >
                                        <span
                                            className="h-7 w-7 rounded-full border border-line"
                                            style={{ backgroundColor: swatchFor(v.color, v.colorHex) }}
                                        />
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Size */}
                    <div className="mt-5">
                        <div className="flex items-center justify-between">
                            <p className="label mb-0">Size</p>
                            <button
                                type="button"
                                onClick={() => setChartOpen(true)}
                                className="flex items-center gap-1.5 text-xs font-bold text-primary"
                            >
                                <Ruler size={14} /> Size guide
                            </button>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">
                            {sizes.map((s) => {
                                const soldOut = (s.stock || 0) <= 0;
                                return (
                                    <button
                                        key={s.size}
                                        type="button"
                                        disabled={soldOut}
                                        onClick={() => {
                                            setSize(s.size);
                                            setQuantity(1);
                                        }}
                                        aria-pressed={size === s.size}
                                        className={cn(
                                            "chip min-w-14 justify-center",
                                            size === s.size && "chip-active",
                                            soldOut && "cursor-not-allowed text-muted line-through opacity-50"
                                        )}
                                    >
                                        {s.size}
                                    </button>
                                );
                            })}
                        </div>

                        {size && stock > 0 && stock <= 5 && (
                            <p className="mt-2 text-xs font-semibold text-primary">
                                Hurry — only {stock} left in {color} / {size}
                            </p>
                        )}
                        {size && stock <= 0 && (
                            <p className="mt-2 text-xs font-semibold text-primary">
                                That size is sold out in {color}
                            </p>
                        )}
                        {!inStock && (
                            <p className="mt-2 text-xs font-semibold text-primary">This product is sold out</p>
                        )}
                    </div>

                    {/* Quantity + desktop actions */}
                    <div className="mt-6 hidden items-center gap-3 lg:flex">
                        <div className="inline-flex items-center rounded-full border border-line">
                            <button
                                type="button"
                                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                className="flex h-12 w-12 items-center justify-center rounded-l-full disabled:opacity-40"
                                disabled={quantity <= 1}
                                aria-label="Decrease quantity"
                            >
                                <Minus size={16} />
                            </button>
                            <span className="w-8 text-center text-sm font-bold tabular-nums">{quantity}</span>
                            <button
                                type="button"
                                onClick={() => setQuantity((q) => Math.min(Math.min(10, stock || 10), q + 1))}
                                className="flex h-12 w-12 items-center justify-center rounded-r-full disabled:opacity-40"
                                disabled={quantity >= Math.min(10, stock || 10)}
                                aria-label="Increase quantity"
                            >
                                <Plus size={16} />
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={handleAdd}
                            disabled={adding || !inStock || (size && stock <= 0)}
                            className="btn-primary flex-1"
                        >
                            {adding ? "Adding…" : inStock ? "Add to cart" : "Sold out"}
                        </button>

                        <button
                            type="button"
                            onClick={() => toggle(product._id)}
                            className="btn-outline h-12 w-12 px-0"
                            aria-label={has(product._id) ? "Remove from wishlist" : "Save to wishlist"}
                            aria-pressed={has(product._id)}
                        >
                            <Heart size={18} className={has(product._id) ? "fill-primary text-primary" : ""} />
                        </button>
                    </div>

                    {/* Trust row */}
                    <ul className="mt-6 grid grid-cols-3 gap-2 border-y border-line py-4 text-center">
                        <li className="flex flex-col items-center gap-1 text-[11px] font-semibold text-muted">
                            <Truck size={17} className="text-ink" aria-hidden="true" />
                            Free over ₹999
                        </li>
                        <li className="flex flex-col items-center gap-1 text-[11px] font-semibold text-muted">
                            <RefreshCcw size={17} className="text-ink" aria-hidden="true" />
                            7-day returns
                        </li>
                        <li className="flex flex-col items-center gap-1 text-[11px] font-semibold text-muted">
                            <ShieldCheck size={17} className="text-ink" aria-hidden="true" />
                            Secure payment
                        </li>
                    </ul>

                    <section className="mt-6" aria-labelledby="description-heading">
                        <h2 id="description-heading" className="text-sm font-bold uppercase tracking-wider">
                            Details
                        </h2>
                        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">
                            {product.description}
                        </p>
                        <dl className="mt-4 grid grid-cols-2 gap-y-2 text-xs">
                            <dt className="text-muted">Category</dt>
                            <dd className="font-semibold">{product.category}</dd>
                            {product.sku && (
                                <>
                                    <dt className="text-muted">SKU</dt>
                                    <dd className="font-semibold">{product.sku}</dd>
                                </>
                            )}
                            <dt className="text-muted">Colours</dt>
                            <dd className="font-semibold">
                                {product.variants?.map((v) => v.color).join(", ") || "—"}
                            </dd>
                        </dl>
                    </section>
                </div>
            </div>

            <div className="shell px-4 sm:px-6 lg:px-8">
                <Reviews
                    productId={product._id}
                    ratingAverage={product.ratingAverage}
                    ratingCount={product.ratingCount}
                />
            </div>

            {related.length > 0 && (
                <ProductRail title="YOU MAY ALSO LIKE" products={related} viewAllTo={`/shop?category=${encodeURIComponent(product.category)}`} />
            )}

            <SizeChart open={chartOpen} onClose={() => setChartOpen(false)} custom={product.sizeChart} />

            {/* Sticky add-to-cart bar, phones only */}
            <div className="fixed inset-x-0 bottom-14 z-40 border-t border-line bg-surface/97 px-3 py-2.5 backdrop-blur lg:hidden">
                <div className="flex items-center gap-2.5">
                    <button
                        type="button"
                        onClick={() => toggle(product._id)}
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line"
                        aria-label={has(product._id) ? "Remove from wishlist" : "Save to wishlist"}
                        aria-pressed={has(product._id)}
                    >
                        <Heart size={19} className={has(product._id) ? "fill-primary text-primary" : ""} />
                    </button>

                    <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] text-muted">
                            {size ? `${color} · ${size}` : "Select a size"}
                        </p>
                        <p className="text-sm font-bold">{money(price * quantity)}</p>
                    </div>

                    <button
                        type="button"
                        onClick={handleAdd}
                        disabled={adding || !inStock}
                        className="btn-primary flex-1"
                    >
                        {adding ? "Adding…" : inStock ? "Add to cart" : "Sold out"}
                    </button>
                </div>
            </div>
        </>
    );
};

export default ProductDetails;
