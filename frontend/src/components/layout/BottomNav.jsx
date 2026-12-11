import { Link, useLocation } from "react-router-dom";
import { Heart, Home, LayoutGrid, ShoppingBag, User } from "lucide-react";
import cn from "../../lib/cn";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { useAuth } from "../../context/AuthContext";

/** Phone-only bottom bar: the five things people actually tap. */
const BottomNav = () => {
    const { pathname, search } = useLocation();
    const { count, openDrawer } = useCart();
    const { count: wishlistCount } = useWishlist();
    const { isAuthenticated } = useAuth();

    const isActive = (to) => {
        const [path] = to.split("?");
        if (path === "/") return pathname === "/";
        return pathname.startsWith(path);
    };

    const items = [
        { label: "Home", to: "/", icon: Home },
        { label: "Shop", to: "/shop", icon: LayoutGrid },
        { label: "Saved", to: "/wishlist", icon: Heart, badge: wishlistCount },
        { label: "Account", to: isAuthenticated ? "/profile" : "/login", icon: User },
    ];

    return (
        <nav
            className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/97 backdrop-blur lg:hidden"
            aria-label="Quick navigation"
        >
            <ul className="mx-auto grid max-w-md grid-cols-5 safe-bottom">
                {items.slice(0, 2).map(({ label, to, icon: Icon }) => (
                    <li key={label}>
                        <Link
                            to={to}
                            className={cn(
                                "flex h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold",
                                isActive(to) ? "text-primary" : "text-muted"
                            )}
                            aria-current={isActive(to) ? "page" : undefined}
                        >
                            <Icon size={21} aria-hidden="true" />
                            {label}
                        </Link>
                    </li>
                ))}

                {/* Cart sits in the middle, raised, because it is the money button. */}
                <li className="relative">
                    <button
                        type="button"
                        onClick={openDrawer}
                        className="absolute left-1/2 top-[-14px] flex h-14 w-14 -translate-x-1/2 flex-col items-center justify-center rounded-full bg-primary text-white shadow-lg shadow-primary/30"
                        aria-label={`Open cart, ${count} items`}
                    >
                        <ShoppingBag size={22} aria-hidden="true" />
                        {count > 0 && (
                            <span className="absolute -right-0.5 top-0 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-ink px-1 text-[10px] font-bold">
                                {count > 9 ? "9+" : count}
                            </span>
                        )}
                    </button>
                </li>

                {items.slice(2).map(({ label, to, icon: Icon, badge }) => (
                    <li key={label}>
                        <Link
                            to={to}
                            className={cn(
                                "relative flex h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold",
                                isActive(to) ? "text-primary" : "text-muted"
                            )}
                            aria-current={isActive(to) ? "page" : undefined}
                        >
                            <Icon size={21} aria-hidden="true" />
                            {label}
                            {badge > 0 && (
                                <span className="absolute right-1/2 top-2 translate-x-3 h-1.5 w-1.5 rounded-full bg-primary" />
                            )}
                        </Link>
                    </li>
                ))}
            </ul>
            {search ? null : null}
        </nav>
    );
};

export default BottomNav;
