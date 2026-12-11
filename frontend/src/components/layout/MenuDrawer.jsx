import { Link } from "react-router-dom";
import { ChevronRight, LogOut, Moon, Package, Settings, Shield, Sun, User } from "lucide-react";
import Sheet from "../ui/Sheet";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

const SHOP_LINKS = [
    { label: "New In", to: "/shop?sort=latest" },
    { label: "T-Shirts", to: "/shop?category=T-Shirts" },
    { label: "Hoodies", to: "/shop?category=Hoodies" },
    { label: "Oversized", to: "/shop?category=Oversized" },
    { label: "Bottoms", to: "/shop?category=Bottoms" },
    { label: "Jackets", to: "/shop?category=Jackets" },
    { label: "Everything", to: "/shop" },
];

const INFO_LINKS = [
    { label: "About us", to: "/about" },
    { label: "Contact", to: "/contact" },
    { label: "Shipping", to: "/shipping" },
    { label: "Returns", to: "/returns" },
    { label: "FAQ", to: "/faq" },
    { label: "Blog", to: "/blog" },
];

const MenuDrawer = ({ open, onClose }) => {
    const { user, isAuthenticated, isAdmin, logout } = useAuth();
    const { isDark, toggle } = useTheme();

    const close = () => onClose?.();

    return (
        <Sheet open={open} onClose={close} side="left" title="Menu">
            <div className="divide-y divide-line">
                <div className="p-4">
                    {isAuthenticated ? (
                        <Link to="/profile" onClick={close} className="flex items-center gap-3">
                            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-base font-bold text-white">
                                {user.name?.charAt(0).toUpperCase()}
                            </span>
                            <span className="min-w-0">
                                <span className="block truncate text-sm font-bold">{user.name}</span>
                                <span className="block truncate text-xs text-muted">{user.email}</span>
                            </span>
                            <ChevronRight size={18} className="ml-auto text-muted" />
                        </Link>
                    ) : (
                        <div className="flex gap-2">
                            <Link to="/login" onClick={close} className="btn-dark flex-1">
                                Sign in
                            </Link>
                            <Link to="/register" onClick={close} className="btn-outline flex-1">
                                Register
                            </Link>
                        </div>
                    )}
                </div>

                <nav className="p-2" aria-label="Shop">
                    <p className="px-2 pb-1 pt-2 text-[11px] font-bold uppercase tracking-widest text-muted">Shop</p>
                    {SHOP_LINKS.map((link) => (
                        <Link
                            key={link.label}
                            to={link.to}
                            onClick={close}
                            className="flex min-h-11 items-center justify-between rounded-lg px-2 text-sm font-semibold hover:bg-surface-alt"
                        >
                            {link.label}
                            <ChevronRight size={16} className="text-muted" />
                        </Link>
                    ))}
                </nav>

                {isAuthenticated && (
                    <nav className="p-2" aria-label="Your account">
                        <p className="px-2 pb-1 pt-2 text-[11px] font-bold uppercase tracking-widest text-muted">You</p>
                        <Link to="/orders" onClick={close} className="flex min-h-11 items-center gap-2.5 rounded-lg px-2 text-sm font-semibold hover:bg-surface-alt">
                            <Package size={17} className="text-muted" /> My orders
                        </Link>
                        <Link to="/profile" onClick={close} className="flex min-h-11 items-center gap-2.5 rounded-lg px-2 text-sm font-semibold hover:bg-surface-alt">
                            <User size={17} className="text-muted" /> Profile &amp; addresses
                        </Link>
                        {isAdmin && (
                            <Link to="/admin" onClick={close} className="flex min-h-11 items-center gap-2.5 rounded-lg px-2 text-sm font-semibold hover:bg-surface-alt">
                                <Shield size={17} className="text-muted" /> Admin panel
                            </Link>
                        )}
                        <Link to="/admin-main" onClick={close} className="flex min-h-11 items-center gap-2.5 rounded-lg px-2 text-sm font-semibold hover:bg-surface-alt">
                            <Settings size={17} className="text-muted" /> Stock panel
                        </Link>
                        <button
                            type="button"
                            onClick={() => {
                                logout();
                                close();
                            }}
                            className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2 text-left text-sm font-semibold text-primary hover:bg-primary-50"
                        >
                            <LogOut size={17} /> Sign out
                        </button>
                    </nav>
                )}

                <div className="p-2">
                    <button
                        type="button"
                        onClick={toggle}
                        className="flex min-h-11 w-full items-center justify-between rounded-lg px-2 text-sm font-medium text-ink hover:bg-surface-alt"
                        aria-pressed={isDark}
                    >
                        <span className="flex items-center gap-2.5">
                            {isDark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
                            {isDark ? "Light theme" : "Dark theme"}
                        </span>
                        <span
                            className={`relative h-6 w-11 rounded-full transition-colors ${isDark ? "bg-primary" : "bg-line"}`}
                            aria-hidden="true"
                        >
                            <span
                                className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow transition-all ${
                                    isDark ? "left-[22px]" : "left-0.5"
                                }`}
                            />
                        </span>
                    </button>
                </div>

                <nav className="p-2 pb-6" aria-label="Information">
                    <p className="px-2 pb-1 pt-2 text-[11px] font-bold uppercase tracking-widest text-muted">Help</p>
                    {INFO_LINKS.map((link) => (
                        <Link
                            key={link.label}
                            to={link.to}
                            onClick={close}
                            className="flex min-h-11 items-center rounded-lg px-2 text-sm text-muted hover:bg-surface-alt hover:text-ink"
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>
            </div>
        </Sheet>
    );
};

export default MenuDrawer;
