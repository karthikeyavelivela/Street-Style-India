import { Minus, Plus } from "lucide-react";
import cn from "../../lib/cn";

/** 44px tap targets so it is usable with a thumb. */
const QuantityStepper = ({ value, onChange, min = 1, max = 10, disabled, className }) => (
    <div className={cn("inline-flex items-center rounded-full border border-line", className)}>
        <button
            type="button"
            onClick={() => onChange(Math.max(min, value - 1))}
            disabled={disabled || value <= min}
            className="flex h-11 w-11 items-center justify-center rounded-l-full text-ink disabled:opacity-40"
            aria-label="Decrease quantity"
        >
            <Minus size={16} />
        </button>
        <span className="w-9 text-center text-sm font-bold tabular-nums" aria-live="polite">
            {value}
        </span>
        <button
            type="button"
            onClick={() => onChange(Math.min(max, value + 1))}
            disabled={disabled || value >= max}
            className="flex h-11 w-11 items-center justify-center rounded-r-full text-ink disabled:opacity-40"
            aria-label="Increase quantity"
        >
            <Plus size={16} />
        </button>
    </div>
);

export default QuantityStepper;
