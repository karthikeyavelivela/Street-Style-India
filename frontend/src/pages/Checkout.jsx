import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, CreditCard, MapPin, ShoppingBag, Truck, Wallet } from "lucide-react";
import api, { errorMessage, fieldErrors } from "../lib/api";
import cn from "../lib/cn";
import Seo from "../components/ui/Seo";
import Img from "../components/ui/Img";
import EmptyState from "../components/ui/EmptyState";
import { money } from "../lib/format";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const EMPTY_ADDRESS = {
    label: "Home",
    fullName: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    pincode: "",
};

const STEPS = [
    { id: 1, label: "Address", icon: MapPin },
    { id: 2, label: "Payment", icon: Wallet },
    { id: 3, label: "Review", icon: Check },
];

/** Loads Razorpay's checkout script once, only when it is needed. */
const loadRazorpay = () =>
    new Promise((resolve) => {
        if (window.Razorpay) return resolve(true);
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });

const Checkout = () => {
    const navigate = useNavigate();
    const toast = useToast();
    const { user, refreshUser } = useAuth();
    const { items, summary, loading: cartLoading, reloadCart } = useCart();

    const [step, setStep] = useState(1);
    const [addresses, setAddresses] = useState([]);
    const [addressId, setAddressId] = useState(null);
    const [showNewAddress, setShowNewAddress] = useState(false);
    const [form, setForm] = useState(EMPTY_ADDRESS);
    const [errors, setErrors] = useState({});
    const [paymentMethod, setPaymentMethod] = useState("COD");
    const [placing, setPlacing] = useState(false);

    useEffect(() => {
        api.get("/auth/addresses")
            .then(({ data }) => {
                setAddresses(data || []);
                const preferred = data?.find((a) => a.isDefault) || data?.[0];
                if (preferred) setAddressId(preferred._id);
                else setShowNewAddress(true);
            })
            .catch(() => setShowNewAddress(true));
    }, []);

    useEffect(() => {
        if (user) {
            setForm((f) => ({
                ...f,
                fullName: f.fullName || user.name || "",
                phone: f.phone || user.phone || "",
            }));
        }
    }, [user]);

    const payable = useMemo(() => summary.total, [summary.total]);
    const selected = addresses.find((a) => a._id === addressId);

    const saveAddress = async (event) => {
        event.preventDefault();
        setErrors({});
        try {
            const { data } = await api.post("/auth/addresses", form);
            setAddresses(data);
            setAddressId(data[data.length - 1]?._id);
            setShowNewAddress(false);
            setForm(EMPTY_ADDRESS);
            refreshUser();
            toast.success("Address saved");
            setStep(2);
        } catch (error) {
            setErrors(fieldErrors(error));
            toast.error(errorMessage(error, "Could not save that address"));
        }
    };

    const placeOrder = async () => {
        if (!addressId) {
            toast.error("Choose a delivery address");
            setStep(1);
            return;
        }
        setPlacing(true);

        try {
            // The server prices the order from the database; we only say what to buy.
            const { data } = await api.post("/orders", { paymentMethod, useCart: true, addressId });
            const order = data.order;

            if (paymentMethod === "COD") {
                await reloadCart();
                navigate(`/order/${order._id}?placed=1`, { replace: true });
                return;
            }

            const ready = await loadRazorpay();
            if (!ready) {
                toast.error("Could not load the payment window. Try Cash on Delivery.");
                setPlacing(false);
                return;
            }

            const rzp = new window.Razorpay({
                key: data.razorpay.keyId,
                order_id: data.razorpay.orderId,
                amount: data.razorpay.amount,
                currency: data.razorpay.currency,
                name: "Street Style India",
                description: `Order ${order.orderNumber}`,
                image: "/logo.png",
                prefill: { name: user?.name, email: user?.email, contact: user?.phone },
                theme: { color: "#DC143C" },
                handler: async (response) => {
                    try {
                        await api.post(`/orders/${order._id}/verify-payment`, {
                            razorpayOrderId: response.razorpay_order_id,
                            razorpayPaymentId: response.razorpay_payment_id,
                            signature: response.razorpay_signature,
                        });
                        await reloadCart();
                        navigate(`/order/${order._id}?placed=1`, { replace: true });
                    } catch (error) {
                        toast.error(errorMessage(error, "We could not confirm that payment"));
                        navigate(`/order/${order._id}`, { replace: true });
                    }
                },
                modal: {
                    ondismiss: () => {
                        setPlacing(false);
                        toast.info("Payment cancelled. Your order is saved as unpaid.");
                        navigate(`/order/${order._id}`, { replace: true });
                    },
                },
            });

            rzp.on("payment.failed", () => {
                toast.error("That payment failed. You can retry from your order page.");
                setPlacing(false);
            });

            rzp.open();
        } catch (error) {
            toast.error(errorMessage(error, "Could not place your order"));
            setPlacing(false);
        }
    };

    if (!cartLoading && items.length === 0) {
        return (
            <>
                <Seo title="Checkout" noIndex />
                <EmptyState
                    icon={ShoppingBag}
                    title="Nothing to check out"
                    message="Your cart is empty."
                    actionLabel="Start shopping"
                    actionTo="/shop"
                />
            </>
        );
    }

    return (
        <>
            <Seo title="Checkout" noIndex />

            <div className="shell px-4 py-6 sm:px-6 lg:px-8">
                <h1 className="font-display text-2xl sm:text-3xl">CHECKOUT</h1>

                <ol className="mt-4 flex items-center gap-2" aria-label="Checkout steps">
                    {STEPS.map(({ id, label, icon: Icon }, index) => (
                        <li key={id} className="flex flex-1 items-center gap-2">
                            <button
                                type="button"
                                onClick={() => id < step && setStep(id)}
                                aria-current={step === id ? "step" : undefined}
                                className={cn(
                                    "flex items-center gap-2 text-xs font-bold uppercase tracking-wider",
                                    step === id ? "text-ink" : step > id ? "text-primary" : "text-muted"
                                )}
                            >
                                <span
                                    className={cn(
                                        "flex h-8 w-8 items-center justify-center rounded-full border-2",
                                        step === id
                                            ? "border-ink bg-ink text-surface"
                                            : step > id
                                              ? "border-primary bg-primary text-white"
                                              : "border-line"
                                    )}
                                >
                                    {step > id ? <Check size={14} /> : <Icon size={14} />}
                                </span>
                                <span className="hidden sm:inline">{label}</span>
                            </button>
                            {index < STEPS.length - 1 && (
                                <span className={cn("h-0.5 flex-1", step > id ? "bg-primary" : "bg-line")} />
                            )}
                        </li>
                    ))}
                </ol>

                <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_340px]">
                    <div>
                        {step === 1 && (
                            <section aria-labelledby="address-heading">
                                <h2 id="address-heading" className="text-sm font-bold uppercase tracking-wider">
                                    Delivery address
                                </h2>

                                {addresses.length > 0 && !showNewAddress && (
                                    <ul className="mt-3 space-y-2">
                                        {addresses.map((address) => (
                                            <li key={address._id}>
                                                <label
                                                    className={cn(
                                                        "flex cursor-pointer gap-3 rounded-xl border p-3.5 transition-colors",
                                                        addressId === address._id
                                                            ? "border-ink bg-surface-alt"
                                                            : "border-line hover:border-muted"
                                                    )}
                                                >
                                                    <input
                                                        type="radio"
                                                        name="address"
                                                        className="mt-1 accent-[var(--color-primary)]"
                                                        checked={addressId === address._id}
                                                        onChange={() => setAddressId(address._id)}
                                                    />
                                                    <span className="min-w-0 text-sm">
                                                        <span className="block font-bold">
                                                            {address.fullName}
                                                            {address.isDefault && (
                                                                <span className="ml-2 rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-bold uppercase text-primary">
                                                                    Default
                                                                </span>
                                                            )}
                                                        </span>
                                                        <span className="mt-0.5 block text-muted">
                                                            {address.addressLine1}
                                                            {address.addressLine2 ? `, ${address.addressLine2}` : ""}
                                                            , {address.city}, {address.state} {address.pincode}
                                                        </span>
                                                        <span className="mt-0.5 block text-muted">{address.phone}</span>
                                                    </span>
                                                </label>
                                            </li>
                                        ))}
                                    </ul>
                                )}

                                {!showNewAddress ? (
                                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                                        <button type="button" onClick={() => setShowNewAddress(true)} className="btn-outline">
                                            + Add a new address
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setStep(2)}
                                            className="btn-primary sm:ml-auto"
                                            disabled={!addressId}
                                        >
                                            Continue to payment
                                        </button>
                                    </div>
                                ) : (
                                    <form onSubmit={saveAddress} className="card mt-3 p-4">
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <div className="sm:col-span-2">
                                                <label className="label" htmlFor="fullName">
                                                    Full name
                                                </label>
                                                <input
                                                    id="fullName"
                                                    className="field"
                                                    value={form.fullName}
                                                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                                                    autoComplete="name"
                                                    required
                                                />
                                                {errors.fullName && <p className="mt-1 text-xs text-primary">{errors.fullName}</p>}
                                            </div>
                                            <div>
                                                <label className="label" htmlFor="phone">
                                                    Mobile number
                                                </label>
                                                <input
                                                    id="phone"
                                                    className="field"
                                                    value={form.phone}
                                                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                                                    inputMode="numeric"
                                                    autoComplete="tel-national"
                                                    maxLength={10}
                                                    placeholder="10-digit number"
                                                    required
                                                />
                                                {errors.phone && <p className="mt-1 text-xs text-primary">{errors.phone}</p>}
                                            </div>
                                            <div>
                                                <label className="label" htmlFor="pincode">
                                                    Pincode
                                                </label>
                                                <input
                                                    id="pincode"
                                                    className="field"
                                                    value={form.pincode}
                                                    onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                                                    inputMode="numeric"
                                                    autoComplete="postal-code"
                                                    maxLength={6}
                                                    required
                                                />
                                                {errors.pincode && <p className="mt-1 text-xs text-primary">{errors.pincode}</p>}
                                            </div>
                                            <div className="sm:col-span-2">
                                                <label className="label" htmlFor="addressLine1">
                                                    House / street
                                                </label>
                                                <input
                                                    id="addressLine1"
                                                    className="field"
                                                    value={form.addressLine1}
                                                    onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
                                                    autoComplete="address-line1"
                                                    required
                                                />
                                                {errors.addressLine1 && (
                                                    <p className="mt-1 text-xs text-primary">{errors.addressLine1}</p>
                                                )}
                                            </div>
                                            <div className="sm:col-span-2">
                                                <label className="label" htmlFor="addressLine2">
                                                    Landmark (optional)
                                                </label>
                                                <input
                                                    id="addressLine2"
                                                    className="field"
                                                    value={form.addressLine2}
                                                    onChange={(e) => setForm({ ...form, addressLine2: e.target.value })}
                                                    autoComplete="address-line2"
                                                />
                                            </div>
                                            <div>
                                                <label className="label" htmlFor="city">
                                                    City
                                                </label>
                                                <input
                                                    id="city"
                                                    className="field"
                                                    value={form.city}
                                                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                                                    autoComplete="address-level2"
                                                    required
                                                />
                                            </div>
                                            <div>
                                                <label className="label" htmlFor="state">
                                                    State
                                                </label>
                                                <input
                                                    id="state"
                                                    className="field"
                                                    value={form.state}
                                                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                                                    autoComplete="address-level1"
                                                    required
                                                />
                                            </div>
                                        </div>

                                        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                                            {addresses.length > 0 && (
                                                <button type="button" onClick={() => setShowNewAddress(false)} className="btn-ghost">
                                                    Cancel
                                                </button>
                                            )}
                                            <button type="submit" className="btn-primary sm:ml-auto">
                                                Save &amp; continue
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </section>
                        )}

                        {step === 2 && (
                            <section aria-labelledby="payment-heading">
                                <h2 id="payment-heading" className="text-sm font-bold uppercase tracking-wider">
                                    Payment method
                                </h2>

                                <div className="mt-3 space-y-2">
                                    <label
                                        className={cn(
                                            "flex cursor-pointer items-start gap-3 rounded-xl border p-4",
                                            paymentMethod === "Razorpay" ? "border-ink bg-surface-alt" : "border-line"
                                        )}
                                    >
                                        <input
                                            type="radio"
                                            name="payment"
                                            className="mt-1 accent-[var(--color-primary)]"
                                            checked={paymentMethod === "Razorpay"}
                                            onChange={() => setPaymentMethod("Razorpay")}
                                        />
                                        <span className="flex-1">
                                            <span className="flex items-center gap-2 text-sm font-bold">
                                                <CreditCard size={16} /> Pay online
                                            </span>
                                            <span className="mt-0.5 block text-xs text-muted">
                                                UPI, cards, net banking and wallets via Razorpay
                                            </span>
                                        </span>
                                    </label>

                                    <label
                                        className={cn(
                                            "flex cursor-pointer items-start gap-3 rounded-xl border p-4",
                                            paymentMethod === "COD" ? "border-ink bg-surface-alt" : "border-line"
                                        )}
                                    >
                                        <input
                                            type="radio"
                                            name="payment"
                                            className="mt-1 accent-[var(--color-primary)]"
                                            checked={paymentMethod === "COD"}
                                            onChange={() => setPaymentMethod("COD")}
                                        />
                                        <span className="flex-1">
                                            <span className="flex items-center gap-2 text-sm font-bold">
                                                <Truck size={16} /> Cash on Delivery
                                            </span>
                                            <span className="mt-0.5 block text-xs text-muted">
                                                Pay the courier when your order arrives
                                            </span>
                                        </span>
                                    </label>
                                </div>

                                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                                    <button type="button" onClick={() => setStep(1)} className="btn-ghost">
                                        Back
                                    </button>
                                    <button type="button" onClick={() => setStep(3)} className="btn-primary sm:ml-auto">
                                        Review order
                                    </button>
                                </div>
                            </section>
                        )}

                        {step === 3 && (
                            <section aria-labelledby="review-heading">
                                <h2 id="review-heading" className="text-sm font-bold uppercase tracking-wider">
                                    Review &amp; place order
                                </h2>

                                <div className="card mt-3 p-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="text-sm">
                                            <p className="font-bold">{selected?.fullName}</p>
                                            <p className="mt-0.5 text-muted">
                                                {selected?.addressLine1}
                                                {selected?.addressLine2 ? `, ${selected.addressLine2}` : ""}, {selected?.city},{" "}
                                                {selected?.state} {selected?.pincode}
                                            </p>
                                            <p className="mt-0.5 text-muted">{selected?.phone}</p>
                                        </div>
                                        <button type="button" onClick={() => setStep(1)} className="text-xs font-bold text-primary">
                                            Change
                                        </button>
                                    </div>

                                    <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-sm">
                                        <span className="font-semibold">
                                            {paymentMethod === "COD" ? "Cash on Delivery" : "Pay online (Razorpay)"}
                                        </span>
                                        <button type="button" onClick={() => setStep(2)} className="text-xs font-bold text-primary">
                                            Change
                                        </button>
                                    </div>
                                </div>

                                <ul className="mt-4 divide-y divide-line border-y border-line">
                                    {items.map((item) => (
                                        <li key={item._id} className="flex gap-3 py-3">
                                            <Img
                                                src={item.image}
                                                alt={item.name}
                                                width={120}
                                                height={150}
                                                sizes="64px"
                                                wrapperClassName="h-20 w-16 shrink-0 rounded-lg"
                                            />
                                            <div className="min-w-0 flex-1 text-sm">
                                                <p className="line-clamp-1 font-semibold">{item.name}</p>
                                                <p className="text-xs text-muted">
                                                    {item.color} · {item.size} · Qty {item.quantity}
                                                </p>
                                            </div>
                                            <p className="text-sm font-bold">{money(item.lineTotal)}</p>
                                        </li>
                                    ))}
                                </ul>

                                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                                    <button type="button" onClick={() => setStep(2)} className="btn-ghost">
                                        Back
                                    </button>
                                    <button
                                        type="button"
                                        onClick={placeOrder}
                                        disabled={placing}
                                        className="btn-primary sm:ml-auto sm:min-w-56"
                                    >
                                        {placing
                                            ? "Placing…"
                                            : paymentMethod === "COD"
                                              ? `Place order · ${money(payable)}`
                                              : `Pay ${money(payable)}`}
                                    </button>
                                </div>
                            </section>
                        )}
                    </div>

                    <aside className="lg:sticky lg:top-28 lg:h-fit" aria-label="Order summary">
                        <div className="card p-4">
                            <h2 className="text-sm font-bold uppercase tracking-wider">
                                Summary ({summary.itemCount} item{summary.itemCount === 1 ? "" : "s"})
                            </h2>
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
                                    <dt>To pay</dt>
                                    <dd>{money(payable)}</dd>
                                </div>
                            </dl>
                            <p className="mt-3 text-[11px] leading-relaxed text-muted">
                                Totals are worked out on our server from live prices, so what you see here is what you pay.
                            </p>
                            <Link to="/cart" className="btn-ghost mt-2 w-full text-xs">
                                Edit cart
                            </Link>
                        </div>
                    </aside>
                </div>
            </div>
        </>
    );
};

export default Checkout;
