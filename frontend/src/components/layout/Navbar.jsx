import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heart, Menu, Search, ShoppingBag, User } from "lucide-react";
import cn from "../../lib/cn";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { useAuth } from "../../context/AuthContext";
import ThemeToggle from "../ui/ThemeToggle";

const LINKS = [
    { label: "New In", to: "/shop?sort=latest" },
    { label: "T-Shirts", to: "/shop?category=T-Shirts" },
    { label: "Hoodies", to: "/shop?category=Hoodies" },
    { label: "Oversized", to: "/shop?category=Oversized" },
    { label: "Bottoms", to: "/shop?category=Bottoms" },
    { label: "Sale", to: "/shop?sort=price-asc" },
];

const Navbar = ({ onOpenMenu }) => {
    const { count, openDrawer } = useCart();
    const { count: wishlistCount } = useWishlist();
    const { isAuthenticated } = useAuth();
    const navigate = useNavigate();

    const [searchOpen, setSearchOpen] = useState(false);
    const [term, setTerm] = useState("");
    const [elevated, setElevated] = useState(false);

    useEffect(() => {
        const onScroll = () => setElevated(window.scrollY > 8);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    const submitSearch = (event) => {
        event.preventDefault();
        const q = term.trim();
        if (!q) return;
        setSearchOpen(false);
        navigate(`/shop?keyword=${encodeURIComponent(q)}`);
    };

    return (
        <header
            className={cn(
                "sticky top-0 z-50 bg-surface/95 backdrop-blur transition-shadow",
                elevated ? "shadow-[0_1px_0_0_var(--color-line),0_6px_18px_-12px_rgba(0,0,0,0.2)]" : "border-b border-line"
            )}
        >
            {/* Thin promo strip, doubles as the free-shipping nudge. */}
            <p className="bg-ink px-4 py-1.5 text-center text-[11px] font-semibold uppercase tracking-[0.12em] text-surface">
                Free shipping over ₹999 · 7-day easy returns
            </p>

            <div className="shell flex items-center gap-2 px-3 py-2.5 sm:px-6 lg:px-8">
                <button
                    type="button"
                    onClick={onOpenMenu}
                    className="-ml-1 flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-surface-alt lg:hidden"
                    aria-label="Open menu"
                >
                    <Menu size={22} />
                </button>

                <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="Street Style India home">
                    <img src="/logo.png" alt="Street Style India" className="dark:invert h-9 w-auto sm:h-10" width="40" height="40" />
                    <span className="hidden font-display text-[15px] leading-none tracking-tight sm:block">
                        STREET STYLE
                        <span className="block text-[10px] tracking-[0.3em] text-primary">INDIA</span>
                    </span>
                </Link>

                <nav className="ml-6 hidden flex-1 items-center gap-6 lg:flex" aria-label="Main">
                    {LINKS.map((link) => (
                        <Link
                            key={link.label}
                            to={link.to}
                            className="text-[13px] font-bold uppercase tracking-wider text-ink transition-colors hover:text-primary"
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>

                <form onSubmit={submitSearch} className="ml-auto hidden max-w-xs flex-1 lg:block">
                    <label className="sr-only" htmlFor="desktop-search">
                        Search products
                    </label>
                    <div className="relative">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
                        <input
                            id="desktop-search"
                            value={term}
                            onChange={(e) => setTerm(e.target.value)}
                            placeholder="Search for hoodies, tees…"
                            className="field h-10 min-h-10 pl-9 text-sm"
                        />
                    </div>
                </form>

                <div className="ml-auto flex items-center gap-0.5 lg:ml-2">
                    <button
                        type="button"
                        onClick={() => setSearchOpen((v) => !v)}
                        className="flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-surface-alt lg:hidden"
                        aria-label="Search"
                        aria-expanded={searchOpen}
                    >
                        <Search size={20} />
                    </button>

                    <ThemeToggle className="hidden h-11 w-11 sm:flex" />

                    <Link
                        to="/wishlist"
                        className="relative hidden h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-surface-alt sm:flex"
                        aria-label={`Wishlist, ${wishlistCount} items`}
                    >
                        <Heart size={20} />
                        {wishlistCount > 0 && (
                            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary" />
                        )}
                    </Link>

                    <Link
                        to={isAuthenticated ? "/profile" : "/login"}
                        className="hidden h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-surface-alt sm:flex"
                        aria-label={isAuthenticated ? "Your account" : "Sign in"}
                    >
                        <User size={20} />
                    </Link>

                    <button
                        type="button"
                        onClick={openDrawer}
                        className="relative flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-surface-alt"
                        aria-label={`Cart, ${count} items`}
                    >
                        <ShoppingBag size={20} />
                        {count > 0 && (
                            <span className="absolute right-0.5 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
                                {count > 9 ? "9+" : count}
                            </span>
                        )}
                    </button>
                </div>
            </div>

            {searchOpen && (
                <form onSubmit={submitSearch} className="border-t border-line px-3 py-2.5 lg:hidden">
                    <label className="sr-only" htmlFor="mobile-search">
                        Search products
                    </label>
                    <div className="relative">
                        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
                        <input
                            id="mobile-search"
                            value={term}
                            onChange={(e) => setTerm(e.target.value)}
                            placeholder="Search for hoodies, tees…"
                            className="field pl-10"
                            autoFocus
                            autoComplete="off"
                        />
                    </div>
                </form>
            )}
        </header>
    );
};

export default Navbar;
