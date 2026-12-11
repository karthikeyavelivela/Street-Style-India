import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, Info, X } from "lucide-react";
import cn from "../lib/cn";

const ToastContext = createContext(null);

export const useToast = () => {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
    return ctx;
};

const ICONS = { success: Check, error: AlertTriangle, info: Info };

const STYLES = {
    success: "bg-ink text-surface",
    error: "bg-primary text-white",
    info: "bg-secondary text-white",
};

let nextId = 0;

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);

    const dismiss = useCallback((id) => {
        setToasts((list) => list.filter((t) => t.id !== id));
    }, []);

    const push = useCallback(
        (message, type = "info", duration = 3500) => {
            if (!message) return;
            const id = (nextId += 1);
            setToasts((list) => [...list.slice(-2), { id, message, type }]);
            window.setTimeout(() => dismiss(id), duration);
        },
        [dismiss]
    );

    const value = useMemo(
        () => ({
            toast: push,
            success: (m, d) => push(m, "success", d),
            error: (m, d) => push(m, "error", d ?? 5000),
            info: (m, d) => push(m, "info", d),
        }),
        [push]
    );

    return (
        <ToastContext.Provider value={value}>
            {children}
            {/* Bottom on phones (above the nav bar), top-right on desktop. */}
            <div
                className="pointer-events-none fixed inset-x-3 bottom-20 z-[100] flex flex-col items-center gap-2
                           sm:inset-x-auto sm:bottom-auto sm:right-5 sm:top-5 sm:items-end"
                role="status"
                aria-live="polite"
            >
                <AnimatePresence initial={false}>
                    {toasts.map(({ id, message, type }) => {
                        const Icon = ICONS[type] || Info;
                        return (
                            <motion.div
                                key={id}
                                layout
                                initial={{ opacity: 0, y: 16, scale: 0.97 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 8, scale: 0.97 }}
                                transition={{ duration: 0.2, ease: "easeOut" }}
                                className={cn(
                                    "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl px-4 py-3 shadow-lg",
                                    STYLES[type] || STYLES.info
                                )}
                            >
                                <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                                <p className="flex-1 text-sm font-medium leading-snug">{message}</p>
                                <button
                                    type="button"
                                    onClick={() => dismiss(id)}
                                    className="shrink-0 opacity-70 hover:opacity-100"
                                    aria-label="Dismiss notification"
                                >
                                    <X size={16} />
                                </button>
                            </motion.div>
                        );
                    })}
                </AnimatePresence>
            </div>
        </ToastContext.Provider>
    );
};
