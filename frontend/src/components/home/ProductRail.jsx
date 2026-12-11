import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api";
import ProductCard from "../product/ProductCard";
import { ProductCardSkeleton } from "../ui/Skeleton";

/**
 * Horizontally scrolling product row (new arrivals, trending, you-may-also-like).
 * Scroll-snap on phones, a plain grid once there is room.
 */
const ProductRail = ({
    title,
    subtitle,
    params = {},
    products: given,
    viewAllTo,
    limit = 8,
    grid = false,
}) => {
    const [products, setProducts] = useState(given || []);
    const [loading, setLoading] = useState(!given);

    useEffect(() => {
        if (given) {
            setProducts(given);
            setLoading(false);
            return;
        }
        let cancelled = false;
        setLoading(true);
        api.get("/products", { params: { limit, ...params } })
            .then(({ data }) => {
                if (!cancelled) setProducts(data.products || []);
            })
            .catch(() => {})
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [JSON.stringify(params), limit, given]);

    if (!loading && products.length === 0) return null;

    return (
        <section className="section" aria-labelledby={`rail-${title}`}>
            <div className="shell">
                <div className="flex items-end justify-between gap-4">
                    <div>
                        <h2 id={`rail-${title}`} className="font-display text-xl sm:text-2xl">
                            {title}
                        </h2>
                        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
                    </div>
                    {viewAllTo && (
                        <Link
                            to={viewAllTo}
                            className="shrink-0 text-xs font-bold uppercase tracking-wider text-primary hover:underline"
                        >
                            View all
                        </Link>
                    )}
                </div>

                {grid ? (
                    <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-7 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
                        {loading
                            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
                            : products.map((p) => <ProductCard key={p._id} product={p} />)}
                    </div>
                ) : (
                    <div className="no-scrollbar -mx-4 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-6 lg:px-0">
                        {loading
                            ? Array.from({ length: 4 }).map((_, i) => (
                                  <div key={i} className="w-[46%] shrink-0 snap-start sm:w-[32%] lg:w-auto">
                                      <ProductCardSkeleton />
                                  </div>
                              ))
                            : products.map((product) => (
                                  <div
                                      key={product._id}
                                      className="w-[46%] shrink-0 snap-start sm:w-[32%] lg:w-auto"
                                  >
                                      <ProductCard product={product} />
                                  </div>
                              ))}
                    </div>
                )}
            </div>
        </section>
    );
};

export default ProductRail;
