import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import cn from "../../lib/cn";

const VARIANTS = {
    bottom: {
        panel: "inset-x-0 bottom-0 max-h-[88vh] rounded-t-2xl",
        initial: { y: "100%" },
        animate: { y: 0 },
        exit: { y: "100%" },
    },
    right: {
        panel: "inset-y-0 right-0 w-full max-w-md",
        initial: { x: "100%" },
        animate: { x: 0 },
        exit: { x: "100%" },
    },
    left: {
        panel: "inset-y-0 left-0 w-[86%] max-w-sm",
        initial: { x: "-100%" },
        animate: { x: 0 },
        exit: { x: "-100%" },
    },
};

/**
 * One component for the mobile filter bottom sheet, the slide-in menu and the
 * cart drawer. Locks background scroll and closes on Escape.
 */
const Sheet = ({ open, onClose, side = "bottom", title, children, footer, className }) => {
    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => e.key === "Escape" && onClose?.();
        const previous = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKey);
        return () => {
            document.body.style.overflow = previous;
            window.removeEventListener("keydown", onKey);
        };
    }, [open, onClose]);

    const variant = VARIANTS[side];

    return createPortal(
        <AnimatePresence>
            {open && (
                <div className="fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label={title}>
                    <motion.button
                        type="button"
                        aria-label="Close"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        onClick={onClose}
                        className="absolute inset-0 h-full w-full cursor-default bg-ink/50"
                    />
                    <motion.div
                        initial={variant.initial}
                        animate={variant.animate}
                        exit={variant.exit}
                        transition={{ type: "spring", damping: 32, stiffness: 320 }}
                        className={cn(
                            "absolute flex flex-col bg-surface shadow-2xl",
                            variant.panel,
                            className
                        )}
                    >
                        {title && (
                            <header className="flex shrink-0 items-center justify-between border-b border-line px-4 py-3.5">
                                <h2 className="text-sm font-bold uppercase tracking-wider">{title}</h2>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="-mr-2 flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-surface-alt"
                                    aria-label="Close"
                                >
                                    <X size={20} />
                                </button>
                            </header>
                        )}
                        <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
                        {footer && (
                            <footer className="shrink-0 border-t border-line bg-surface px-4 py-3 safe-bottom">
                                {footer}
                            </footer>
                        )}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body
    );
};

export default Sheet;
