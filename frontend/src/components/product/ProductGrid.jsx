import ProductCard from "./ProductCard";
import { ProductGridSkeleton } from "../ui/Skeleton";

const ProductGrid = ({ products = [], loading, skeletonCount = 8, className }) => {
    if (loading && products.length === 0) return <ProductGridSkeleton count={skeletonCount} />;

    return (
        <div
            className={`grid grid-cols-2 gap-x-3 gap-y-7 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 ${className || ""}`}
        >
            {products.map((product, index) => (
                <ProductCard key={product._id || product.id} product={product} priority={index < 4} />
            ))}
        </div>
    );
};

export default ProductGrid;
