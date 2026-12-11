import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import api, { errorMessage } from "../lib/api";
import Seo from "../components/ui/Seo";
import ProductGrid from "../components/product/ProductGrid";
import EmptyState from "../components/ui/EmptyState";
import { ProductGridSkeleton } from "../components/ui/Skeleton";
import { useWishlist } from "../context/WishlistContext";
import { useToast } from "../context/ToastContext";

const Wishlist = () => {
    const toast = useToast();
    const { ids } = useWishlist();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;

        api.get("/auth/wishlist")
            .then(({ data }) => !cancelled && setProducts(data || []))
            .catch((error) => !cancelled && toast.error(errorMessage(error, "Could not load your wishlist")))
            .finally(() => !cancelled && setLoading(false));

        return () => {
            cancelled = true;
        };
        // Refetch when the saved set changes, so removing a card updates the list.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ids.length]);

    return (
        <>
            <Seo title="Wishlist" noIndex />

            <div className="shell px-4 py-6 sm:px-6 lg:px-8">
                <h1 className="font-display text-2xl sm:text-3xl">WISHLIST</h1>
                <p className="mt-1 text-sm text-muted">
                    {products.length} saved {products.length === 1 ? "piece" : "pieces"}
                </p>

                {loading ? (
                    <div className="mt-6">
                        <ProductGridSkeleton count={6} />
                    </div>
                ) : products.length === 0 ? (
                    <EmptyState
                        icon={Heart}
                        title="Nothing saved yet"
                        message="Tap the heart on any product to keep it here for later."
                        actionLabel="Browse the shop"
                        actionTo="/shop"
                    />
                ) : (
                    <div className="mt-5">
                        <ProductGrid products={products} />
                    </div>
                )}
            </div>
        </>
    );
};

export default Wishlist;
