import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api, { errorMessage } from "../lib/api";
import { useToast } from "./ToastContext";

const AuthContext = createContext(null);

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
    return ctx;
};

/**
 * Session state. The token itself lives in an httpOnly cookie that this code
 * cannot read, so "am I signed in?" is answered by asking the server once on
 * boot (GET /auth/me) and then tracking it in memory.
 */
export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const toast = useToast();

    useEffect(() => {
        let cancelled = false;

        const boot = async () => {
            try {
                const { data } = await api.get("/auth/me");
                if (!cancelled) setUser(data.user);
            } catch {
                // 401 simply means "signed out" — not an error worth showing.
                if (!cancelled) setUser(null);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        boot();
        return () => {
            cancelled = true;
        };
    }, []);

    const login = useCallback(
        async (email, password) => {
            try {
                const { data } = await api.post("/auth/login", { email, password });
                setUser(data.user);
                return { ok: true, user: data.user };
            } catch (error) {
                return { ok: false, message: errorMessage(error, "Could not sign you in") };
            }
        },
        []
    );

    const register = useCallback(async (payload) => {
        try {
            const { data } = await api.post("/auth/register", payload);
            setUser(data.user);
            return { ok: true, user: data.user };
        } catch (error) {
            return { ok: false, message: errorMessage(error, "Could not create your account") };
        }
    }, []);

    const logout = useCallback(async () => {
        try {
            await api.post("/auth/logout");
        } finally {
            setUser(null);
            toast.info("Signed out");
        }
    }, [toast]);

    const refreshUser = useCallback(async () => {
        try {
            const { data } = await api.get("/auth/me");
            setUser(data.user);
            return data.user;
        } catch {
            setUser(null);
            return null;
        }
    }, []);

    const value = useMemo(
        () => ({
            user,
            loading,
            isAuthenticated: Boolean(user),
            isAdmin: user?.role === "admin",
            login,
            register,
            logout,
            refreshUser,
            setUser,
        }),
        [user, loading, login, register, logout, refreshUser]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
