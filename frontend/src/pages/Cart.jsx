import { Link } from "react-router-dom";
import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import Seo from "../components/ui/Seo";
import Img from "../components/ui/Img";
import QuantityStepper from "../components/ui/QuantityStepper";
import EmptyState from "../components/ui/EmptyState";
import { RowSkeleton } from "../components/ui/Skeleton";
import { money } from "../lib/format";
import { useCart } from "../context/CartContext";

const Cart = () => {
    const { items, summary, loading, updateQuantity, removeItem } = useCart();
    const hasUnavailable = items.some((i) => i.inStock === false);

    return (
        <>
            <Seo title="Your cart" noIndex />

            <div className="shell px-4 py-6 sm:px-6 lg:px-8">
                <h1 className="font-display text-2xl sm:text-3xl">YOUR CART</h1>

                {loading ? (
                    <div className="mt-6">
                        <RowSkeleton rows={3} />
                    </div>
                ) : items.length === 0 ? (
                    <EmptyState
                        icon={ShoppingBag}
                        title="Your cart is empty"
                        message="Nothing here yet. Free shipping kicks in at ₹999."
                        actionLabel="Start shopping"
                        actionTo="/shop"
                    />
                ) : (
                    <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_340px]">
                        <ul className="divide-y divide-line border-y border-line">
                            {items.map((item) => (
                                <li key={item._id} className="flex gap-3 py-4 sm:gap-4">
                                    <Link to={`/product/${item.slug || item.productId}`} className="shrink-0">
                                        <Img
                                            src={item.image}
                                            alt={item.name}
                                            width={200}
                                            height={260}
                                            sizes="96px"
                                            wrapperClassName="h-28 w-24 rounded-lg sm:h-32 sm:w-28"
                                        />
                                    </Link>

                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <Link
                                                    to={`/product/${item.slug || item.productId}`}
                                                    className="line-clamp-2 text-sm font-semibold hover:text-primary sm:text-base"
                                                >
                                                    {item.name}
                                                </Link>
                                                <p className="mt-0.5 text-xs text-muted">
                                                    {item.color} · Size {item.size}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => removeItem(item._id)}
                                                className="-mr-1 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-alt hover:text-primary"
                                                aria-label={`Remove ${item.name}`}
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>

                                        {item.inStock === false && (
                                            <p className="mt-1.5 rounded-lg bg-primary-50 px-2 py-1 text-xs font-semibold text-primary">
                                                {item.stock === 0
                                                    ? "Sold out — remove it to continue"
                                                    : `Only ${item.stock} left — lower the quantity`}
                                            </p>
                                        )}

                                        <div className="mt-2.5 flex items-center justify-between">
                                            <QuantityStepper
                                                value={item.quantity}
                                                onChange={(q) => updateQuantity(item._id, q)}
                                                max={Math.min(10, item.stock || 10)}
                                            />
                                            <div className="text-right">
                                                <p className="text-sm font-bold">{money(item.lineTotal)}</p>
                                                {item.mrp > item.price && (
                                                    <p className="text-xs text-muted line-through">
                                                        {money(item.mrp * item.quantity)}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>

                        <aside className="lg:sticky lg:top-28 lg:h-fit" aria-label="Order summary">
                            <div className="card p-4">
                                <h2 className="text-sm font-bold uppercase tracking-wider">Summary</h2>

                                <dl className="mt-3 space-y-2 text-sm">
                                    <div className="flex justify-between">
                                        <dt className="text-muted">Items</dt>
                                        <dd>{money(summary.itemsTotal)}</dd>
                                    </div>
                                    {summary.discountTotal > 0 && (
                                        <div className="flex justify-between text-primary">
                                            <dt>You save</dt>
                                            <dd>− {money(summary.discountTotal)}</dd>
                                        </div>
                                    )}
                                    <div className="flex justify-between">
                                        <dt className="text-muted">Shipping</dt>
                                        <dd>{summary.shippingFee === 0 ? "Free" : money(summary.shippingFee)}</dd>
                                    </div>
                                    <div className="flex justify-between border-t border-line pt-2 text-base font-bold">
                                        <dt>Total</dt>
                                        <dd>{money(summary.total)}</dd>
                                    </div>
                                </dl>

                                {summary.shippingFee > 0 && (
                                    <p className="mt-3 rounded-lg bg-surface-alt px-3 py-2 text-xs text-muted">
                                        Add {money(summary.amountToFreeShipping)} more for free shipping.
                                    </p>
                                )}

                                <Link
                                    to="/checkout"
                                    className="btn-primary mt-4 w-full"
                                    aria-disabled={hasUnavailable}
                                    onClick={(e) => hasUnavailable && e.preventDefault()}
                                >
                                    Checkout <ArrowRight size={16} />
                                </Link>

                                {hasUnavailable && (
                                    <p className="mt-2 text-center text-xs font-semibold text-primary">
                                        Fix the flagged items to continue
                                    </p>
                                )}

                                <Link to="/shop" className="btn-ghost mt-1 w-full text-xs">
                                    Continue shopping
                                </Link>
                            </div>
                        </aside>
                    </div>
                )}
            </div>
        </>
    );
};

export default Cart;
