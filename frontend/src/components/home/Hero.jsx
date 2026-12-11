import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import Img from "../ui/Img";

const FALLBACK = [
    {
        title: "STREET STYLE INDIA",
        subtitle: "Heavyweight hoodies and oversized tees, made in India.",
        image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&q=80&w=1800",
        cta: "Shop the drop",
        link: "/shop",
    },
];

/** Hero carousel. Slides come from /admin/sections; the fallback keeps the page alive. */
const Hero = ({ sectionData }) => {
    const slides = sectionData?.slides?.length ? sectionData.slides : FALLBACK;
    const [index, setIndex] = useState(0);

    useEffect(() => {
        if (slides.length < 2) return undefined;
        const timer = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), 6000);
        return () => window.clearInterval(timer);
    }, [slides.length]);

    const slide = slides[index];

    return (
        <section className="relative isolate overflow-hidden bg-ink" aria-label="Featured">
            <div className="relative h-[72vh] min-h-[460px] w-full sm:h-[78vh] lg:h-[86vh]">
                <AnimatePresence initial={false} mode="popLayout">
                    <motion.div
                        key={index}
                        initial={{ opacity: 0, scale: 1.04 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className="absolute inset-0"
                    >
                        <Img
                            src={slide.mobileImage || slide.image}
                            alt={slide.title || "Street Style India"}
                            width={1600}
                            priority
                            sizes="100vw"
                            wrapperClassName="h-full w-full"
                            className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/40 to-ink/10" />
                    </motion.div>
                </AnimatePresence>

                <div className="absolute inset-x-0 bottom-0 px-5 pb-10 sm:px-8 lg:pb-16">
                    <div className="shell">
                        <motion.div
                            key={`copy-${index}`}
                            initial={{ opacity: 0, y: 18 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.1 }}
                            className="max-w-xl text-white"
                        >
                            {sectionData?.subtitle && <p className="eyebrow mb-2">{sectionData.subtitle}</p>}
                            <h1 className="font-display text-3xl leading-[1.05] sm:text-5xl lg:text-6xl">
                                {slide.title}
                            </h1>
                            {slide.subtitle && (
                                <p className="mt-3 max-w-md text-sm leading-relaxed text-white/80 sm:text-base">
                                    {slide.subtitle}
                                </p>
                            )}
                            <div className="mt-6 flex flex-wrap gap-3">
                                <Link to={slide.link || "/shop"} className="btn-primary px-7">
                                    {slide.cta || "Shop now"}
                                </Link>
                                <Link
                                    to="/shop?sort=latest"
                                    className="btn border border-white/60 text-white hover:bg-white hover:text-ink"
                                >
                                    New arrivals
                                </Link>
                            </div>
                        </motion.div>
                    </div>
                </div>

                {slides.length > 1 && (
                    <div className="absolute bottom-4 right-5 flex gap-1.5 sm:right-8">
                        {slides.map((_, i) => (
                            <button
                                key={i}
                                type="button"
                                onClick={() => setIndex(i)}
                                aria-label={`Show slide ${i + 1}`}
                                aria-current={i === index}
                                className={`h-1.5 rounded-full transition-all ${
                                    i === index ? "w-7 bg-white" : "w-1.5 bg-white/50"
                                }`}
                            />
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
};

export default Hero;
