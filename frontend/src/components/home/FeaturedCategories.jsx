import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Img from "../ui/Img";

const FALLBACK = [
    { title: "Hoodies", image: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&q=80&w=800", link: "/shop?category=Hoodies" },
    { title: "T-Shirts", image: "https://images.unsplash.com/photo-1503342394128-c104d54dba01?auto=format&fit=crop&q=80&w=800", link: "/shop?category=T-Shirts" },
    { title: "Oversized", image: "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&q=80&w=800", link: "/shop?category=Oversized" },
    { title: "Bottoms", image: "https://images.unsplash.com/photo-1517445312882-bc9910d016b7?auto=format&fit=crop&q=80&w=800", link: "/shop?category=Bottoms" },
];

const FeaturedCategories = ({ sectionData }) => {
    const categories = sectionData?.categories?.length ? sectionData.categories : FALLBACK;

    return (
        <section className="section" aria-labelledby="categories-heading">
            <div className="shell">
                <h2 id="categories-heading" className="font-display text-xl sm:text-2xl">
                    {sectionData?.title || "SHOP BY CATEGORY"}
                </h2>
                {sectionData?.subtitle && <p className="mt-1 text-sm text-muted">{sectionData.subtitle}</p>}

                <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
                    {categories.map((category, i) => (
                        <motion.div
                            key={category.title + i}
                            initial={{ opacity: 0, y: 14 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-40px" }}
                            transition={{ duration: 0.35, delay: i * 0.05 }}
                        >
                            <Link
                                to={category.link || `/shop?category=${encodeURIComponent(category.title)}`}
                                className="group relative block aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-surface-alt"
                            >
                                <Img
                                    src={category.image}
                                    alt={category.title}
                                    width={600}
                                    height={750}
                                    sizes="(max-width: 1024px) 48vw, 300px"
                                    wrapperClassName="h-full w-full"
                                    className="transition-transform duration-500 group-hover:scale-105"
                                />
                                <span className="absolute inset-0 bg-gradient-to-t from-ink/80 to-transparent" />
                                <span className="absolute inset-x-3 bottom-3 flex items-center justify-between text-white">
                                    <span className="font-display text-base sm:text-lg">{category.title}</span>
                                    <span className="text-[11px] font-semibold uppercase tracking-wider opacity-80 group-hover:opacity-100">
                                        Shop →
                                    </span>
                                </span>
                            </Link>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default FeaturedCategories;
