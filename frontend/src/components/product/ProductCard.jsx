import { memo } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import cn from "../../lib/cn";
import Img from "../ui/Img";
import Price from "../ui/Price";
import Rating from "../ui/Rating";
import { useWishlist } from "../../context/WishlistContext";
import { swatchFor } from "../../lib/format";

const TAG_LABEL = { hot: "Hot", new: "New", sale: "Sale" };

const ProductCard = ({ product, priority = false, className }) => {
    const { has, toggle } = useWishlist();
    const id = product._id || product.id;
    const to = `/product/${product.slug || id}`;
    const saved = has(id);

    const price = product.finalPrice ?? product.price;
    const colors = (product.variants || []).map((v) => ({ color: v.color, hex: v.colorHex })).slice(0, 4);
    const soldOut = (product.availableStock ?? 1) <= 0;

    return (
        <motion.article
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className={cn("group relative", className)}
        >
            <Link to={to} className="block">
                <div className="relative aspect-[3/4] overflow-hidden rounded-[var(--radius-card)] bg-surface-alt">
                    <Img
                        src={product.images?.[0] || product.variants?.[0]?.images?.[0]}
                        alt={product.name}
                        width={600}
                        height={800}
                        priority={priority}
                        sizes="(max-width: 640px) 48vw, (max-width: 1024px) 32vw, 300px"
                        wrapperClassName="h-full w-full"
                        className="transition-transform duration-500 group-hover:scale-[1.04]"
                    />

                    {/* Second photo fades in on hover — desktop nicety, no cost on mobile. */}
                    {product.images?.[1] && (
                        <Img
                            src={product.images[1]}
                            alt=""
                            width={600}
                            height={800}
                            sizes="(max-width: 640px) 48vw, 300px"
                            wrapperClassName="absolute inset-0 hidden h-full w-full opacity-0 transition-opacity duration-500 group-hover:opacity-100 lg:block"
                        />
                    )}

                    <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
                        {product.discount > 0 && (
                            <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white">
                                {product.discount}% OFF
                            </span>
                        )}
                        {TAG_LABEL[product.tag] && (
                            <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold uppercase text-surface">
                                {TAG_LABEL[product.tag]}
                            </span>
                        )}
                    </div>

                    {soldOut && (
                        <span className="absolute inset-x-0 bottom-0 bg-ink/85 py-1.5 text-center text-[11px] font-bold uppercase tracking-widest text-surface">
                            Sold out
                        </span>
                    )}
                </div>
            </Link>

            <button
                type="button"
                onClick={() => toggle(id)}
                aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
                aria-pressed={saved}
                className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm backdrop-blur transition-colors hover:text-primary"
            >
                <Heart size={17} className={saved ? "fill-primary text-primary" : ""} />
            </button>

            <div className="mt-2.5 space-y-1">
                <h3 className="text-[13px] font-semibold leading-snug">
                    <Link to={to} className="line-clamp-2 hover:text-primary">
                        {product.name}
                    </Link>
                </h3>
                <Price price={price} mrp={product.price} discount={product.discount} size="sm" />
                {product.ratingCount > 0 && (
                    <Rating value={product.ratingAverage} count={product.ratingCount} size={11} />
                )}
                {colors.length > 1 && (
                    <div className="flex items-center gap-1 pt-0.5" aria-label={`${colors.length} colours`}>
                        {colors.map(({ color, hex }) => (
                            <span
                                key={color}
                                title={color}
                                style={{ backgroundColor: swatchFor(color, hex) }}
                                className="h-3 w-3 rounded-full border border-line"
                            />
                        ))}
                    </div>
                )}
            </div>
        </motion.article>
    );
};

export default memo(ProductCard);
