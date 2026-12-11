import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ExternalLink, LogOut, Menu, X } from "lucide-react";
import cn from "../../lib/cn";
import ThemeToggle from "../ui/ThemeToggle";

/**
 * The frame both panels share: a fixed sidebar from lg up, and a top bar with a
 * slide-in drawer below that, so a phone gets the full menu with one tap.
 */
const AdminShell = ({ title, subtitle, nav, user, onLogout, children }) => {
    const { pathname } = useLocation();
    const [open, setOpen] = useState(false);

    useEffect(() => setOpen(false), [pathname]);

    const links = (
        <nav className="flex flex-col gap-1" aria-label={title}>
            {nav.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                    key={to}
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                        cn(
                            "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                            isActive ? "bg-primary text-white" : "text-ink/70 hover:bg-surface-alt hover:text-ink"
                        )
                    }
                >
                    <Icon size={17} />
                    {label}
                </NavLink>
            ))}
        </nav>
    );

    return (
        <div className="min-h-dvh bg-surface-alt">
            {/* Mobile top bar */}
            <header className="sticky top-0 z-40 flex items-center gap-2 border-b border-line bg-surface px-3 py-2.5 lg:hidden">
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface-alt"
                    aria-label="Open the menu"
                >
                    <Menu size={20} />
                </button>
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold uppercase tracking-wider">{title}</p>
                    {subtitle && <p className="truncate text-[11px] text-muted">{subtitle}</p>}
                </div>
                <ThemeToggle />
                <button
                    type="button"
                    onClick={onLogout}
                    className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-surface-alt hover:text-primary"
                    aria-label="Sign out"
                >
                    <LogOut size={18} />
                </button>
            </header>

            {/* Mobile drawer */}
            {open && (
                <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
                    <button
                        type="button"
                        className="absolute inset-0 bg-black/40"
                        onClick={() => setOpen(false)}
                        aria-label="Close the menu"
                    />
                    <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col bg-surface p-3">
                        <div className="flex items-center justify-between px-1 pb-3">
                            <img src="/logo.png" alt="Street Style India" className="dark:invert h-9 w-auto" />
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface-alt"
                                aria-label="Close the menu"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        {links}
                        <div className="mt-auto space-y-1 border-t border-line pt-3">
                            <Link
                                to="/"
                                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink/70 hover:bg-surface-alt"
                            >
                                <ExternalLink size={17} /> View the store
                            </Link>
                            <button
                                type="button"
                                onClick={onLogout}
                                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-primary hover:bg-primary-50"
                            >
                                <LogOut size={17} /> Sign out
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="lg:flex">
                {/* Desktop sidebar */}
                <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-surface p-3 lg:flex">
                    <div className="px-1 pb-4">
                        <img src="/logo.png" alt="Street Style India" className="dark:invert h-10 w-auto" />
                        <p className="mt-2 text-xs font-bold uppercase tracking-wider">{title}</p>
                        {subtitle && <p className="text-[11px] text-muted">{subtitle}</p>}
                    </div>

                    {links}

                    <div className="mt-auto space-y-1 border-t border-line pt-3">
                        {user && (
                            <p className="truncate px-3 pb-1 text-[11px] text-muted">
                                Signed in as <span className="font-semibold text-ink">{user}</span>
                            </p>
                        )}
                        <Link
                            to="/"
                            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink/70 hover:bg-surface-alt"
                        >
                            <ExternalLink size={17} /> View the store
                        </Link>
                        <div className="flex items-center justify-between rounded-xl px-3 py-1 text-sm font-semibold text-ink/70">
                            Theme
                            <ThemeToggle />
                        </div>
                        <button
                            type="button"
                            onClick={onLogout}
                            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-primary hover:bg-primary-50"
                        >
                            <LogOut size={17} /> Sign out
                        </button>
                    </div>
                </aside>

                <main className="min-w-0 flex-1 px-3 py-4 pb-16 sm:px-5 lg:px-6 lg:py-6">{children}</main>
            </div>
        </div>
    );
};

export default AdminShell;
