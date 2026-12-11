import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SlidersHorizontal, X } from "lucide-react";
import api from "../lib/api";
import Seo from "../components/ui/Seo";
import ProductGrid from "../components/product/ProductGrid";
import FilterPanel from "../components/shop/FilterPanel";
import SortSelect from "../components/shop/SortSelect";
import Sheet from "../components/ui/Sheet";
import EmptyState from "../components/ui/EmptyState";
import { PackageSearch } from "lucide-react";

const FILTER_KEYS = ["keyword", "category", "colors", "sizes", "minPrice", "maxPrice", "inStock", "sort"];

const Shop = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [meta, setMeta] = useState(null);
    const [products, setProducts] = useState([]);
    const [pageInfo, setPageInfo] = useState({ total: 0, pages: 1, page: 1, hasMore: false });
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [filtersOpen, setFiltersOpen] = useState(false);

    const filters = useMemo(() => {
        const result = {};
        FILTER_KEYS.forEach((key) => {
            const value = searchParams.get(key);
            if (value) result[key] = value;
        });
        return result;
    }, [searchParams]);

    const activeCount = Object.keys(filters).filter((k) => !["sort", "keyword"].includes(k)).length;

    useEffect(() => {
        api.get("/products/meta")
            .then(({ data }) => setMeta(data))
            .catch(() => setMeta({ categories: [], colors: [], sizes: [], minPrice: 0, maxPrice: 5000 }));
    }, []);

    const fetchPage = useCallback(
        async (page, append) => {
            append ? setLoadingMore(true) : setLoading(true);
            try {
                const { data } = await api.get("/products", {
                    params: { ...filters, page, limit: 12 },
                });
                setProducts((prev) => (append ? [...prev, ...(data.products || [])] : data.products || []));
                setPageInfo({
                    total: data.total,
                    pages: data.pages,
                    page: data.page,
                    hasMore: data.hasMore,
                });
            } catch {
                if (!append) setProducts([]);
            } finally {
                append ? setLoadingMore(false) : setLoading(false);
            }
        },
        [filters]
    );

    useEffect(() => {
        fetchPage(1, false);
    }, [fetchPage]);

    const updateFilters = (patch) => {
        const next = new URLSearchParams(searchParams);
        Object.entries(patch).forEach(([key, value]) => {
            if (value === undefined || value === "" || value === null) next.delete(key);
            else next.set(key, value);
        });
        setSearchParams(next, { replace: true });
    };

    const clearAll = () => {
        const next = new URLSearchParams();
        const keyword = searchParams.get("keyword");
        const sort = searchParams.get("sort");
        if (keyword) next.set("keyword", keyword);
        if (sort) next.set("sort", sort);
        setSearchParams(next, { replace: true });
    };

    const heading = filters.keyword
        ? `Results for “${filters.keyword}”`
        : filters.category
          ? filters.category.split(",").join(", ")
          : "All products";

    return (
        <>
            <Seo
                title={heading}
                description={`Shop ${heading.toLowerCase()} at Street Style India. Free shipping over ₹999.`}
            />

            <div className="shell px-4 pt-5 sm:px-6 lg:px-8">
                <h1 className="font-display text-2xl sm:text-3xl">{heading}</h1>
                <p className="mt-1 text-sm text-muted">
                    {loading ? "Loading…" : `${pageInfo.total} product${pageInfo.total === 1 ? "" : "s"}`}
                </p>
            </div>

            {/* Sticky control bar — filters live in a bottom sheet on phones. */}
            <div className="sticky top-[52px] z-30 mt-4 border-y border-line bg-surface/95 backdrop-blur lg:top-[60px]">
                <div className="shell flex items-center gap-2 px-4 py-2.5 sm:px-6 lg:px-8">
                    <button
                        type="button"
                        onClick={() => setFiltersOpen(true)}
                        className="chip lg:hidden"
                        aria-label="Open filters"
                    >
                        <SlidersHorizontal size={15} />
                        Filters
                        {activeCount > 0 && (
                            <span className="ml-0.5 rounded-full bg-primary px-1.5 text-[10px] font-bold text-white">
                                {activeCount}
                            </span>
                        )}
                    </button>

                    {activeCount > 0 && (
                        <button type="button" onClick={clearAll} className="chip gap-1 text-primary">
                            <X size={13} /> Clear
                        </button>
                    )}

                    <SortSelect
                        value={filters.sort || "latest"}
                        onChange={(sort) => updateFilters({ sort })}
                        className="ml-auto w-[170px]"
                    />
                </div>
            </div>

            <div className="shell flex gap-8 px-4 py-6 sm:px-6 lg:px-8">
                <aside className="hidden w-60 shrink-0 lg:block" aria-label="Filters">
                    <div className="sticky top-32">
                        <div className="flex items-center justify-between">
                            <h2 className="text-xs font-bold uppercase tracking-widest">Filters</h2>
                            {activeCount > 0 && (
                                <button type="button" onClick={clearAll} className="text-xs font-semibold text-primary">
                                    Clear all
                                </button>
                            )}
                        </div>
                        <FilterPanel meta={meta} filters={filters} onChange={updateFilters} />
                    </div>
                </aside>

                <div className="min-w-0 flex-1">
                    {!loading && products.length === 0 ? (
                        <EmptyState
                            icon={PackageSearch}
                            title="Nothing matched that"
                            message="Try removing a filter, or search for something else."
                            actionLabel="Clear filters"
                            onAction={clearAll}
                        />
                    ) : (
                        <>
                            <ProductGrid products={products} loading={loading} />

                            {pageInfo.hasMore && (
                                <div className="mt-10 flex justify-center">
                                    <button
                                        type="button"
                                        onClick={() => fetchPage(pageInfo.page + 1, true)}
                                        className="btn-outline px-8"
                                        disabled={loadingMore}
                                    >
                                        {loadingMore ? "Loading…" : "Load more"}
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            <Sheet
                open={filtersOpen}
                onClose={() => setFiltersOpen(false)}
                side="bottom"
                title="Filters"
                footer={
                    <div className="flex gap-2">
                        <button type="button" onClick={clearAll} className="btn-outline flex-1">
                            Clear all
                        </button>
                        <button type="button" onClick={() => setFiltersOpen(false)} className="btn-primary flex-[2]">
                            Show {pageInfo.total} products
                        </button>
                    </div>
                }
            >
                <div className="px-4 pb-2">
                    <FilterPanel meta={meta} filters={filters} onChange={updateFilters} />
                </div>
            </Sheet>
        </>
    );
};

export default Shop;
