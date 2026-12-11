import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api, { errorMessage } from "../lib/api";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";

const WishlistContext = createContext(null);
const GUEST_KEY = "ssi.wishlist.v1";

export const useWishlist = () => {
    const ctx = useContext(WishlistContext);
    if (!ctx) throw new Error("useWishlist must be used inside <WishlistProvider>");
    return ctx;
};

const readGuest = () => {
    try {
        const raw = JSON.parse(localStorage.getItem(GUEST_KEY) || "[]");
        return Array.isArray(raw) ? raw : [];
    } catch {
        return [];
    }
};

export const WishlistProvider = ({ children }) => {
    const { isAuthenticated, user, loading: authLoading } = useAuth();
    const toast = useToast();
    const [ids, setIds] = useState([]);

    useEffect(() => {
        if (authLoading) return;
        if (isAuthenticated) {
            setIds((user?.wishlist || []).map(String));
            // Carry anything saved while browsing as a guest into the account.
            const guest = readGuest();
            if (guest.length) {
                Promise.all(guest.map((id) => api.post(`/auth/wishlist/${id}`).catch(() => null)))
                    .then(() => api.get("/auth/me"))
                    .then(({ data }) => setIds((data.user.wishlist || []).map(String)))
                    .catch(() => {})
                    .finally(() => localStorage.removeItem(GUEST_KEY));
            }
        } else {
            setIds(readGuest());
        }
    }, [authLoading, isAuthenticated, user]);

    const has = useCallback((productId) => ids.includes(String(productId)), [ids]);

    const toggle = useCallback(
        async (productId) => {
            const id = String(productId);

            if (!isAuthenticated) {
                const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
                setIds(next);
                try {
                    localStorage.setItem(GUEST_KEY, JSON.stringify(next));
                } catch {
                    /* private mode */
                }
                toast.success(next.includes(id) ? "Saved to your wishlist" : "Removed from your wishlist");
                return;
            }

            // Optimistic: the heart fills instantly, and reverts if the call fails.
            const was = ids.includes(id);
            setIds(was ? ids.filter((x) => x !== id) : [...ids, id]);
            try {
                const { data } = await api.post(`/auth/wishlist/${id}`);
                setIds((data.wishlist || []).map(String));
                toast.success(data.saved ? "Saved to your wishlist" : "Removed from your wishlist");
            } catch (error) {
                setIds(ids);
                toast.error(errorMessage(error, "Could not update your wishlist"));
            }
        },
        [ids, isAuthenticated, toast]
    );

    const value = useMemo(() => ({ ids, count: ids.length, has, toggle }), [ids, has, toggle]);

    return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
};
