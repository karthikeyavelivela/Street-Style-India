import cn from "../../lib/cn";

/** Page title row for a panel screen. */
export const PanelHeader = ({ title, subtitle, children }) => (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
            <h1 className="font-display text-xl sm:text-2xl">{title}</h1>
            {subtitle && <p className="mt-0.5 text-xs text-muted sm:text-sm">{subtitle}</p>}
        </div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
);

/** One number with a label, used across both dashboards. */
export const StatCard = ({ label, value, hint, icon: Icon, tone = "default" }) => (
    <div className="rounded-xl border border-line bg-surface p-3.5">
        <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">{label}</p>
            {Icon && (
                <span
                    className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-lg",
                        tone === "primary" ? "bg-primary-50 text-primary" : "bg-surface-alt text-muted"
                    )}
                >
                    <Icon size={15} />
                </span>
            )}
        </div>
        <p className="mt-1.5 text-xl font-bold tabular-nums sm:text-2xl">{value}</p>
        {hint && <p className="mt-0.5 text-[11px] text-muted">{hint}</p>}
    </div>
);

/** A white card with an optional heading, for charts and tables. */
export const Panel = ({ title, action, children, className }) => (
    <section className={cn("rounded-xl border border-line bg-surface p-3.5 sm:p-4", className)}>
        {(title || action) && (
            <div className="mb-3 flex items-center justify-between gap-2">
                {title && <h2 className="text-xs font-bold uppercase tracking-wider">{title}</h2>}
                {action}
            </div>
        )}
        {children}
    </section>
);

/** Prev / next pager shared by every table. */
export const Pager = ({ page, pages, onChange }) => {
    if (pages <= 1) return null;
    return (
        <div className="mt-3 flex items-center justify-between gap-2">
            <button type="button" className="btn-outline text-xs" disabled={page <= 1} onClick={() => onChange(page - 1)}>
                Previous
            </button>
            <span className="text-xs text-muted">
                Page {page} of {pages}
            </span>
            <button
                type="button"
                className="btn-outline text-xs"
                disabled={page >= pages}
                onClick={() => onChange(page + 1)}
            >
                Next
            </button>
        </div>
    );
};

/** "Nothing matched" row inside a table body. */
export const EmptyRow = ({ colSpan, message = "Nothing here yet." }) => (
    <tr>
        <td colSpan={colSpan} className="px-3 py-10 text-center text-sm text-muted">
            {message}
        </td>
    </tr>
);

/** Table shell with horizontal scroll on small screens. */
export const TableWrap = ({ children }) => (
    <div className="-mx-3.5 overflow-x-auto sm:mx-0">
        <table className="w-full min-w-[640px] border-collapse text-sm">{children}</table>
    </div>
);

export const Th = ({ children, className }) => (
    <th
        className={cn(
            "border-b border-line px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wider text-muted",
            className
        )}
    >
        {children}
    </th>
);

export const Td = ({ children, className }) => (
    <td className={cn("border-b border-line px-3 py-2.5 align-middle", className)}>{children}</td>
);
