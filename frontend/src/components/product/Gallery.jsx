import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import cn from "../../lib/cn";
import Img from "../ui/Img";
import { imageUrl } from "../../lib/cloudinary";

/**
 * Product gallery.
 *   phone   — native horizontal swipe with snap points and dots
 *   desktop — thumbnail rail plus hover-to-zoom
 *   both    — tap/click opens a full-screen zoom view
 */
const Gallery = ({ images = [], alt }) => {
    const [index, setIndex] = useState(0);
    const [zoomOpen, setZoomOpen] = useState(false);
    const [origin, setOrigin] = useState("50% 50%");
    const trackRef = useRef(null);

    const safeImages = images.filter(Boolean);
    const count = safeImages.length;

    const goTo = useCallback((next) => {
        const track = trackRef.current;
        if (!track) return;
        const clamped = Math.max(0, Math.min(next, track.children.length - 1));
        track.scrollTo({ left: clamped * track.clientWidth, behavior: "smooth" });
        setIndex(clamped);
    }, []);

    // Keeps the dots in step with a finger swipe.
    const onScroll = () => {
        const track = trackRef.current;
        if (!track || !track.clientWidth) return;
        setIndex(Math.round(track.scrollLeft / track.clientWidth));
    };

    useEffect(() => {
        if (!zoomOpen) return undefined;
        const onKey = (e) => {
            if (e.key === "Escape") setZoomOpen(false);
            if (e.key === "ArrowRight") setIndex((i) => Math.min(count - 1, i + 1));
            if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [zoomOpen, count]);

    if (count === 0) {
        return <div className="aspect-[4/5] w-full rounded-[var(--radius-card)] bg-surface-alt" />;
    }

    return (
        <div className="lg:flex lg:gap-4">
            {/* Desktop thumbnail rail */}
            {count > 1 && (
                <div className="hidden w-20 shrink-0 flex-col gap-2 lg:flex">
                    {safeImages.map((src, i) => (
                        <button
                            key={src + i}
                            type="button"
                            onClick={() => goTo(i)}
                            className={cn(
                                "overflow-hidden rounded-lg border-2 transition-colors",
                                i === index ? "border-ink" : "border-transparent hover:border-line"
                            )}
                            aria-label={`View image ${i + 1}`}
                            aria-current={i === index}
                        >
                            <Img src={src} alt="" width={120} height={150} sizes="80px" wrapperClassName="aspect-[4/5]" />
                        </button>
                    ))}
                </div>
            )}

            <div className="relative min-w-0 flex-1">
                <div
                    ref={trackRef}
                    onScroll={onScroll}
                    className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-[var(--radius-card)]"
                    style={{ scrollbarWidth: "none" }}
                >
                    {safeImages.map((src, i) => (
                        <button
                            key={src + i}
                            type="button"
                            onClick={() => setZoomOpen(true)}
                            onMouseMove={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                setOrigin(
                                    `${((e.clientX - rect.left) / rect.width) * 100}% ${((e.clientY - rect.top) / rect.height) * 100}%`
                                );
                            }}
                            className="group relative w-full shrink-0 snap-center overflow-hidden bg-surface-alt"
                            aria-label={`Open image ${i + 1} full screen`}
                        >
                            <Img
                                src={src}
                                alt={`${alt} — image ${i + 1}`}
                                width={1000}
                                height={1250}
                                priority={i === 0}
                                sizes="(max-width: 1024px) 100vw, 560px"
                                wrapperClassName="aspect-[4/5] w-full"
                                className="transition-transform duration-300 lg:group-hover:scale-[1.6]"
                                style={{ transformOrigin: origin }}
                            />
                            <span className="pointer-events-none absolute bottom-3 right-3 hidden rounded-full bg-white/90 p-2 text-ink shadow lg:block">
                                <ZoomIn size={16} />
                            </span>
                        </button>
                    ))}
                </div>

                {count > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={() => goTo(index - 1)}
                            disabled={index === 0}
                            className="absolute left-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow disabled:opacity-0 lg:flex"
                            aria-label="Previous image"
                        >
                            <ChevronLeft size={18} />
                        </button>
                        <button
                            type="button"
                            onClick={() => goTo(index + 1)}
                            disabled={index === count - 1}
                            className="absolute right-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow disabled:opacity-0 lg:flex"
                            aria-label="Next image"
                        >
                            <ChevronRight size={18} />
                        </button>

                        <div className="mt-3 flex justify-center gap-1.5 lg:hidden">
                            {safeImages.map((src, i) => (
                                <button
                                    key={`dot-${i}`}
                                    type="button"
                                    onClick={() => goTo(i)}
                                    aria-label={`Go to image ${i + 1}`}
                                    className={cn(
                                        "h-1.5 rounded-full transition-all",
                                        i === index ? "w-6 bg-ink" : "w-1.5 bg-line"
                                    )}
                                />
                            ))}
                        </div>
                    </>
                )}
            </div>

            {zoomOpen && (
                <div
                    className="fixed inset-0 z-[95] flex items-center justify-center bg-ink/95 p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Zoomed product image"
                    onClick={() => setZoomOpen(false)}
                >
                    <img
                        src={imageUrl(safeImages[index], { width: 1400 })}
                        alt={`${alt} — zoomed`}
                        className="max-h-full max-w-full object-contain"
                    />
                    <button
                        type="button"
                        onClick={() => setZoomOpen(false)}
                        className="absolute right-4 top-4 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white"
                    >
                        Close
                    </button>
                </div>
            )}
        </div>
    );
};

export default Gallery;
