import { createContext, useContext, useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Boxes, LayoutDashboard, Loader2, Receipt, Users, Wallet } from "lucide-react";
import api, { errorMessage } from "../../lib/api";
import AdminShell from "../../components/admin/AdminShell";
import Seo from "../../components/ui/Seo";
import { FullPageSpinner } from "../../components/layout/RequireAuth";
import { useToast } from "../../context/ToastContext";
import Dashboard from "./Dashboard";
import Products from "./Products";
import Sales from "./Sales";
import Expenses from "./Expenses";
import Employees from "./Employees";

const NAV = [
    { to: "/admin-main", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/admin-main/products", label: "Stock", icon: Boxes },
    { to: "/admin-main/sales", label: "Offline sales", icon: Receipt },
    { to: "/admin-main/expenses", label: "Expenses", icon: Wallet },
    { to: "/admin-main/employees", label: "Employees", icon: Users },
];

const StockAdminContext = createContext(null);
export const useStockAdmin = () => useContext(StockAdminContext);

/** The stock panel. Its own session cookie, separate from a customer's. */
const AdminMain = () => {
    const toast = useToast();
    const [session, setSession] = useState(null);
    const [checking, setChecking] = useState(true);

    useEffect(() => {
        api.get("/admin-main/me")
            .then(({ data }) => setSession(data.stockAdmin || data))
            .catch(() => setSession(null))
            .finally(() => setChecking(false));
    }, []);

    const logout = async () => {
        try {
            await api.post("/admin-main/logout");
        } finally {
            setSession(null);
            toast.info("Signed out of the stock panel");
        }
    };

    if (checking) return <FullPageSpinner />;
    if (!session) return <StockLogin onDone={setSession} />;

    return (
        <StockAdminContext.Provider value={{ session, logout }}>
            <Seo title="Stock panel" noIndex />
            <AdminShell
                title="Stock panel"
                subtitle="Street Style India"
                user={session.name || session.username}
                nav={NAV}
                onLogout={logout}
            >
                <Routes>
                    <Route index element={<Dashboard />} />
                    <Route path="products" element={<Products />} />
                    <Route path="sales" element={<Sales />} />
                    <Route path="expenses" element={<Expenses />} />
                    <Route path="employees" element={<Employees />} />
                    <Route path="*" element={<Navigate to="/admin-main" replace />} />
                </Routes>
            </AdminShell>
        </StockAdminContext.Provider>
    );
};

/** Username + 6-digit PIN. The API locks an account after repeated misses. */
const StockLogin = ({ onDone }) => {
    const [username, setUsername] = useState("");
    const [pin, setPin] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const submit = async (event) => {
        event.preventDefault();
        setError("");

        if (!/^\d{6}$/.test(pin)) {
            setError("Your PIN is 6 digits.");
            return;
        }

        setBusy(true);
        try {
            const { data } = await api.post("/admin-main/auth", { username: username.trim().toLowerCase(), pin });
            onDone(data.stockAdmin);
        } catch (err) {
            setError(errorMessage(err, "That username or PIN is wrong"));
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <Seo title="Stock panel" noIndex />
            <div className="flex min-h-dvh items-center justify-center bg-surface-alt px-4">
                <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-line bg-surface p-5" noValidate>
                    <img src="/logo.png" alt="Street Style India" className="dark:invert mx-auto h-11 w-auto" />
                    <h1 className="mt-4 text-center font-display text-xl">STOCK PANEL</h1>
                    <p className="mt-1 text-center text-xs text-muted">Staff only. Sign in with your username and PIN.</p>

                    {error && (
                        <p role="alert" className="mt-4 rounded-xl bg-primary-50 px-3 py-2.5 text-sm font-semibold text-primary">
                            {error}
                        </p>
                    )}

                    <div className="mt-4">
                        <label className="label" htmlFor="s-username">
                            Username
                        </label>
                        <input
                            id="s-username"
                            className="field"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            autoCapitalize="none"
                            autoComplete="username"
                            required
                        />
                    </div>

                    <div className="mt-3">
                        <label className="label" htmlFor="s-pin">
                            6-digit PIN
                        </label>
                        <input
                            id="s-pin"
                            className="field text-center text-lg tracking-[0.5em]"
                            value={pin}
                            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                            inputMode="numeric"
                            autoComplete="current-password"
                            maxLength={6}
                            required
                        />
                    </div>

                    <button type="submit" className="btn-primary mt-4 w-full" disabled={busy}>
                        {busy ? (
                            <>
                                <Loader2 size={16} className="animate-spin" /> Checking…
                            </>
                        ) : (
                            "Sign in"
                        )}
                    </button>
                </form>
            </div>
        </>
    );
};

export default AdminMain;
