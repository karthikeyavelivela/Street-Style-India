import { useEffect, useState } from "react";
import api from "../lib/api";
import Seo from "../components/ui/Seo";
import Hero from "../components/home/Hero";
import FeaturedCategories from "../components/home/FeaturedCategories";
import ProductRail from "../components/home/ProductRail";
import VideoReels from "../components/home/VideoReels";
import WhyChoose from "../components/home/WhyChoose";
import CustomerReviews from "../components/home/CustomerReviews";
import Newsletter from "../components/home/Newsletter";
import ScrollingText from "../components/home/ScrollingText";
import { Skeleton } from "../components/ui/Skeleton";

/**
 * The home page is assembled from whatever the admin has configured in
 * /admin/sections — order, titles and visibility all come from the API, so a
 * change there shows here on the next load with no deploy.
 */
const SECTION_COMPONENTS = {
    hero: (s) => <Hero key={s._id} sectionData={s} />,
    "featured-categories": (s) => <FeaturedCategories key={s._id} sectionData={s} />,
    "new-arrivals": (s) => (
        <ProductRail
            key={s._id}
            title={s.title || "NEW ARRIVALS"}
            subtitle={s.subtitle}
            params={{ sort: "latest" }}
            viewAllTo="/shop?sort=latest"
        />
    ),
    "trending-products": (s) => (
        <ProductRail
            key={s._id}
            title={s.title || "TRENDING NOW"}
            subtitle={s.subtitle}
            params={{ trending: "true" }}
            viewAllTo="/shop"
        />
    ),
    "video-reels": (s) => <VideoReels key={s._id} sectionData={s} />,
    "why-choose": (s) => <WhyChoose key={s._id} sectionData={s} />,
    "customer-reviews": (s) => <CustomerReviews key={s._id} sectionData={s} />,
    newsletter: (s) => <Newsletter key={s._id} sectionData={s} />,
    "scrolling-text": (s) => <ScrollingText key={s._id} sectionData={s} />,
    // Rendered as text, never as HTML, so a section cannot inject script.
    custom: (s) => (
        <section key={s._id} className="section">
            <div className="shell">
                {s.title && <h2 className="font-display text-xl sm:text-2xl">{s.title}</h2>}
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">{s.content}</p>
            </div>
        </section>
    ),
};

const DEFAULT_LAYOUT = [
    { _id: "d-hero", type: "hero" },
    { _id: "d-cat", type: "featured-categories" },
    { _id: "d-new", type: "new-arrivals" },
    { _id: "d-trend", type: "trending-products" },
    { _id: "d-marquee", type: "scrolling-text" },
    { _id: "d-why", type: "why-choose" },
    { _id: "d-reviews", type: "customer-reviews" },
    { _id: "d-news", type: "newsletter" },
];

const Home = () => {
    const [sections, setSections] = useState(null);

    useEffect(() => {
        let cancelled = false;
        api.get("/sections")
            .then(({ data }) => {
                if (!cancelled) setSections(Array.isArray(data) && data.length ? data : DEFAULT_LAYOUT);
            })
            // If the API is unreachable the storefront still renders.
            .catch(() => !cancelled && setSections(DEFAULT_LAYOUT));
        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <>
            <Seo
                title={null}
                description="Street Style India — heavyweight hoodies, oversized tees and streetwear made in India. Free shipping over ₹999, easy 7-day returns."
            />

            {sections === null ? (
                <div className="space-y-6">
                    <Skeleton className="h-[72vh] min-h-[460px] w-full rounded-none" />
                    <div className="shell grid grid-cols-2 gap-3 px-4 lg:grid-cols-4">
                        {[0, 1, 2, 3].map((i) => (
                            <Skeleton key={i} className="aspect-[4/5] w-full" />
                        ))}
                    </div>
                </div>
            ) : (
                sections
                    .filter((s) => s.isActive !== false)
                    .map((section) => SECTION_COMPONENTS[section.type]?.(section) ?? null)
            )}
        </>
    );
};

export default Home;
