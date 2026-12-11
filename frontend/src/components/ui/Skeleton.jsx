import cn from "../../lib/cn";

export const Skeleton = ({ className }) => <div className={cn("skeleton", className)} aria-hidden="true" />;

export const ProductCardSkeleton = () => (
    <div className="space-y-3">
        <Skeleton className="aspect-[3/4] w-full rounded-[var(--radius-card)]" />
        <Skeleton className="h-3.5 w-4/5" />
        <Skeleton className="h-3.5 w-1/3" />
    </div>
);

export const ProductGridSkeleton = ({ count = 8 }) => (
    <div className="grid grid-cols-2 gap-x-3 gap-y-7 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
        {Array.from({ length: count }).map((_, i) => (
            <ProductCardSkeleton key={i} />
        ))}
    </div>
);

export const ProductDetailSkeleton = () => (
    <div className="shell grid gap-8 px-4 py-6 lg:grid-cols-2 lg:px-8">
        <Skeleton className="aspect-[4/5] w-full rounded-[var(--radius-card)]" />
        <div className="space-y-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-7 w-3/4" />
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-11 w-full rounded-full" />
        </div>
    </div>
);

export const RowSkeleton = ({ rows = 5 }) => (
    <div className="space-y-2">
        {Array.from({ length: rows }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-xl" />
        ))}
    </div>
);

export default Skeleton;
