import { Star } from "lucide-react";
import cn from "../../lib/cn";

const Rating = ({ value = 0, count, size = 14, className, showCount = true }) => (
    <div className={cn("flex items-center gap-1.5", className)}>
        <span className="flex" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((n) => (
                <Star
                    key={n}
                    size={size}
                    className={
                        n <= Math.round(value) ? "fill-primary text-primary" : "fill-line text-line"
                    }
                />
            ))}
        </span>
        <span className="sr-only">{`${value} out of 5 stars`}</span>
        {showCount && (
            <span className="text-xs font-medium text-muted">
                {count ? `${Number(value).toFixed(1)} (${count})` : "No reviews yet"}
            </span>
        )}
    </div>
);

export default Rating;
