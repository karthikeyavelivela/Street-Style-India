import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import api, { errorMessage } from "../lib/api";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";

const CartContext = createContext(null);
const GUEST_KEY = "ssi.guestCart.v2";

export const useCart = () => {
    const ctx = useContext(CartContext);
    if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
    return ctx;
};

const readGuestCart = () => {
    try {
        const raw = localStorage.getItem(GUEST_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

const writeGuestCart = (items) => {
    try {
        localStorage.setItem(GUEST_KEY, JSON.stringify(items));
    } catch {
        /* storage full or blocked (iOS private mode) — cart stays in memory */
    }
};

const emptySummary = {
    itemCount: 0,
    itemsTotal: 0,
    discountTotal: 0,
    shippingFee: 0,
    total: 0,
    freeShippingThreshold: 999,
    amountToFreeShipping: 999,
};

/**
 * One cart with two backends:
 *   - signed in  -> the DB, through /api/cart (prices come from the server)
 *   - guest      -> localStorage, priced locally from the product data we hold
 * On login the guest cart is POSTed to /api/cart/merge and then cleared.
 */
export const CartProvider = ({ children }) => {
    const { isAuthenticated, loading: authLoading } = useAuth();
    const toast = useToast();

    const [items, setItems] = useState([]);
    const [summary, setSummary] = useState(emptySummary);
    const [loading, setLoading] = useState(true);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const mergedFor = useRef(null);

    const applyServerCart = useCallback((data) => {
        setItems(data.items || []);
        setSummary({ ...emptySummary, ...(data.summary || {}) });
    }, []);

    /** Recomputes a guest cart's totals from the snapshot stored with each line. */
    const applyGuestCart = useCallback((guestItems) => {
        const priced = guestItems.map((item) => ({
            ...item,
            _id: `${item.productId}-${item.size}-${item.color}`,
            lineTotal: (item.price || 0) * item.quantity,
            inStock: true,
        }));
        const itemsTotal = priced.reduce((sum, i) => sum + i.lineTotal, 0);
        const mrpTotal = priced.reduce((sum, i) => sum + (i.mrp || i.price || 0) * i.quantity, 0);
        const threshold = emptySummary.freeShippingThreshold;
        const shippingFee = itemsTotal === 0 || itemsTotal >= threshold ? 0 : 79;

        setItems(priced);
        setSummary({
            ...emptySummary,
            itemCount: priced.reduce((sum, i) => sum + i.quantity, 0),
            itemsTotal,
            discountTotal: Math.max(0, mrpTotal - itemsTotal),
            shippingFee,
            total: itemsTotal + shippingFee,
            amountToFreeShipping: Math.max(0, threshold - itemsTotal),
        });
    }, []);

    const loadCart = useCallback(async () => {
        if (!isAuthenticated) {
            applyGuestCart(readGuestCart());
            setLoading(false);
            return;
        }
        try {
            const { data } = await api.get("/cart");
            applyServerCart(data);
        } catch (error) {
            toast.error(errorMessage(error, "Could not load your cart"));
        } finally {
            setLoading(false);
        }
    }, [isAuthenticated, applyGuestCart, applyServerCart, toast]);

    // On sign-in: merge whatever the guest collected, then load the real cart.
    useEffect(() => {
        if (authLoading) return;

        const run = async () => {
            if (!isAuthenticated) {
                mergedFor.current = null;
                applyGuestCart(readGuestCart());
                setLoading(false);
                return;
            }

            if (mergedFor.current === "done") {
                await loadCart();
                return;
            }

            const guestItems = readGuestCart();
            mergedFor.current = "done";
            setLoading(true);

            try {
                if (guestItems.length) {
                    const { data } = await api.post("/cart/merge", {
                        items: guestItems.map(({ productId, quantity, size, color }) => ({
                            productId,
                            quantity,
                            size,
                            color,
                        })),
                    });
                    applyServerCart(data);
                    writeGuestCart([]);
                    toast.success("Your cart was saved to your account");
                } else {
                    const { data } = await api.get("/cart");
                    applyServerCart(data);
                }
            } catch (error) {
                toast.error(errorMessage(error, "Could not sync your cart"));
            } finally {
                setLoading(false);
            }
        };

        run();
        // loadCart is intentionally left out: it changes with isAuthenticated.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [authLoading, isAuthenticated]);

    const addItem = useCallback(
        async (product, { size, color, quantity = 1 }) => {
            if (!size) return { ok: false, message: "Please pick a size" };
            if (!color) return { ok: false, message: "Please pick a colour" };

            if (!isAuthenticated) {
                const guest = readGuestCart();
                const key = (i) => `${i.productId}-${i.size}-${i.color}`;
                const line = {
                    productId: product._id,
                    slug: product.slug,
                    name: product.name,
                    price: product.finalPrice ?? product.price,
                    mrp: product.price,
                    image: product.variants?.find((v) => v.color === color)?.images?.[0] || product.images?.[0],
                    size,
                    color,
                    quantity,
                };
                const existing = guest.find((i) => key(i) === key(line));
                const next = existing
                    ? guest.map((i) => (key(i) === key(line) ? { ...i, quantity: Math.min(10, i.quantity + quantity) } : i))
                    : [...guest, line];
                writeGuestCart(next);
                applyGuestCart(next);
                setDrawerOpen(true);
                return { ok: true };
            }

            try {
                const { data } = await api.post("/cart", {
                    productId: product._id,
                    size,
                    color,
                    quantity,
                });
                applyServerCart(data);
                setDrawerOpen(true);
                return { ok: true };
            } catch (error) {
                return { ok: false, message: errorMessage(error, "Could not add that to your cart") };
            }
        },
        [isAuthenticated, applyGuestCart, applyServerCart]
    );

    const updateQuantity = useCallback(
        async (itemId, quantity) => {
            if (quantity < 1) return;

            if (!isAuthenticated) {
                const next = readGuestCart().map((i) =>
                    `${i.productId}-${i.size}-${i.color}` === itemId ? { ...i, quantity } : i
                );
                writeGuestCart(next);
                applyGuestCart(next);
                return;
            }
            try {
                const { data } = await api.put(`/cart/${itemId}`, { quantity });
                applyServerCart(data);
            } catch (error) {
                toast.error(errorMessage(error, "Could not update the quantity"));
            }
        },
        [isAuthenticated, applyGuestCart, applyServerCart, toast]
    );

    const removeItem = useCallback(
        async (itemId) => {
            if (!isAuthenticated) {
                const next = readGuestCart().filter(
                    (i) => `${i.productId}-${i.size}-${i.color}` !== itemId
                );
                writeGuestCart(next);
                applyGuestCart(next);
                return;
            }
            try {
                const { data } = await api.delete(`/cart/${itemId}`);
                applyServerCart(data);
            } catch (error) {
                toast.error(errorMessage(error, "Could not remove that item"));
            }
        },
        [isAuthenticated, applyGuestCart, applyServerCart, toast]
    );

    const clearCart = useCallback(async () => {
        if (!isAuthenticated) {
            writeGuestCart([]);
            applyGuestCart([]);
            return;
        }
        try {
            const { data } = await api.delete("/cart");
            applyServerCart(data);
        } catch {
            /* ignore: the order flow clears the cart server-side anyway */
        }
    }, [isAuthenticated, applyGuestCart, applyServerCart]);

    const value = useMemo(
        () => ({
            items,
            summary,
            loading,
            count: summary.itemCount,
            drawerOpen,
            openDrawer: () => setDrawerOpen(true),
            closeDrawer: () => setDrawerOpen(false),
            addItem,
            updateQuantity,
            removeItem,
            clearCart,
            reloadCart: loadCart,
        }),
        [items, summary, loading, drawerOpen, addItem, updateQuantity, removeItem, clearCart, loadCart]
    );

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
