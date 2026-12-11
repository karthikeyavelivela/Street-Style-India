import cn from "../../lib/cn";
import { money } from "../../lib/format";

/** Final price, MRP strike-through and the discount badge, always in that order. */
const Price = ({ price, mrp, discount, size = "md", className }) => {
    const showMrp = mrp && mrp > price;
    const sizes = {
        sm: { now: "text-sm font-bold", was: "text-xs", off: "text-[10px]" },
        md: { now: "text-base font-bold", was: "text-sm", off: "text-xs" },
        lg: { now: "text-2xl font-extrabold", was: "text-base", off: "text-xs" },
    }[size];

    return (
        <div className={cn("flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
            <span className={cn(sizes.now, "text-ink")}>{money(price)}</span>
            {showMrp && (
                <>
                    <span className={cn(sizes.was, "text-muted line-through")}>{money(mrp)}</span>
                    {Boolean(discount) && (
                        <span className={cn(sizes.off, "font-bold uppercase text-primary")}>
                            {discount}% off
                        </span>
                    )}
                </>
            )}
        </div>
    );
};

export default Price;
