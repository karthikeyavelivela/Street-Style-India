import cn from "../../lib/cn";

/* The dark: text shades keep every pill readable once the tinted backgrounds
   flip to their dark equivalents. */
const TONES = {
    Placed: "bg-surface-alt text-ink",
    Packed: "bg-secondary-50 text-secondary dark:text-secondary-300",
    Shipped: "bg-secondary-100 text-secondary dark:text-secondary-300",
    Delivered: "bg-primary text-white",
    Cancelled: "bg-primary-50 text-primary dark:text-primary-400",
    Returned: "bg-primary-50 text-primary dark:text-primary-400",
};

/** One pill, one meaning — used in My Orders, order detail and both admin panels. */
const StatusBadge = ({ status, className }) => (
    <span
        className={cn(
            "inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
            TONES[status] || "bg-surface-alt text-muted",
            className
        )}
    >
        {status}
    </span>
);

export default StatusBadge;
