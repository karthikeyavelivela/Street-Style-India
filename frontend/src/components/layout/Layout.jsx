import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import BottomNav from "./BottomNav";
import MenuDrawer from "./MenuDrawer";
import CartDrawer from "./CartDrawer";
import Footer from "./Footer";

const Layout = ({ children }) => {
    const [menuOpen, setMenuOpen] = useState(false);
    const { pathname } = useLocation();

    // Close the menu whenever the route changes.
    useEffect(() => setMenuOpen(false), [pathname]);

    return (
        <div className="flex min-h-screen flex-col">
            <a
                href="#main"
                className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[200] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-surface"
            >
                Skip to content
            </a>

            <Navbar onOpenMenu={() => setMenuOpen(true)} />
            <MenuDrawer open={menuOpen} onClose={() => setMenuOpen(false)} />
            <CartDrawer />

            <main id="main" className="flex-1 pb-16 lg:pb-0">
                {children}
            </main>

            <Footer />
            <BottomNav />
        </div>
    );
};

export default Layout;
