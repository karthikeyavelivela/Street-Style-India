import { Link } from "react-router-dom";
import { ShoppingBag, Trash2 } from "lucide-react";
import Sheet from "../ui/Sheet";
import Img from "../ui/Img";
import QuantityStepper from "../ui/QuantityStepper";
import EmptyState from "../ui/EmptyState";
import { money } from "../../lib/format";
import { useCart } from "../../context/CartContext";

const CartDrawer = () => {
    const { items, summary, drawerOpen, closeDrawer, updateQuantity, removeItem } = useCart();

    const footer = items.length ? (
        <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Subtotal</span>
                <span className="font-bold">{money(summary.itemsTotal)}</span>
            </div>
            {summary.shippingFee > 0 ? (
                <p className="text-xs text-muted">
                    Add {money(summary.amountToFreeShipping)} more for free shipping
                </p>
            ) : (
                <p className="text-xs font-semibold text-primary">Free shipping unlocked</p>
            )}
            <Link to="/checkout" onClick={closeDrawer} className="btn-primary w-full">
                Checkout · {money(summary.total)}
            </Link>
            <Link to="/cart" onClick={closeDrawer} className="btn-ghost w-full text-xs">
                View full cart
            </Link>
        </div>
    ) : null;

    return (
        <Sheet open={drawerOpen} onClose={closeDrawer} side="right" title={`Cart (${summary.itemCount})`} footer={footer}>
            {items.length === 0 ? (
                <EmptyState
                    icon={ShoppingBag}
                    title="Your cart is empty"
                    message="Pick something up — free shipping over ₹999."
                    actionLabel="Start shopping"
                    actionTo="/shop"
                />
            ) : (
                <ul className="divide-y divide-line">
                    {items.map((item) => (
                        <li key={item._id} className="flex gap-3 p-4">
                            <Link to={`/product/${item.slug || item.productId}`} onClick={closeDrawer} className="shrink-0">
                                <Img
                                    src={item.image}
                                    alt={item.name}
                                    width={160}
                                    height={200}
                                    sizes="80px"
                                    wrapperClassName="h-24 w-20 rounded-lg"
                                />
                            </Link>
                            <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                    <Link
                                        to={`/product/${item.slug || item.productId}`}
                                        onClick={closeDrawer}
                                        className="line-clamp-2 text-sm font-semibold"
                                    >
                                        {item.name}
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={() => removeItem(item._id)}
                                        className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-alt hover:text-primary"
                                        aria-label={`Remove ${item.name}`}
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                                <p className="mt-0.5 text-xs text-muted">
                                    {item.color} · Size {item.size}
                                </p>
                                {item.inStock === false && (
                                    <p className="mt-1 text-xs font-semibold text-primary">
                                        Only {item.stock} left — reduce the quantity
                                    </p>
                                )}
                                <div className="mt-2 flex items-center justify-between">
                                    <QuantityStepper
                                        value={item.quantity}
                                        onChange={(q) => updateQuantity(item._id, q)}
                                        max={Math.min(10, item.stock || 10)}
                                    />
                                    <span className="text-sm font-bold">{money(item.lineTotal)}</span>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </Sheet>
    );
};

export default CartDrawer;
