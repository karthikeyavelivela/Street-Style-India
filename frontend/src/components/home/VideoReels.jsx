import React, { useRef, useState, useCallback } from 'react';

const reelsData = [
    {
        id: 1,
        title: "Shop Tour ✨",
        subtitle: "Behind the scenes",
        video: "https://videos.pexels.com/video-files/5702282/5702282-uhd_1440_2560_25fps.mp4",
        poster: "https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&q=80&w=400",
        tag: "SHOP"
    },
    {
        id: 2,
        title: "Customer Review ⭐",
        subtitle: "@priya_styles",
        video: "https://videos.pexels.com/video-files/6567903/6567903-uhd_1440_2560_30fps.mp4",
        poster: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=400",
        tag: "REVIEW"
    },
    {
        id: 3,
        title: "New Drop 🔥",
        subtitle: "Summer collection",
        video: "https://videos.pexels.com/video-files/5384697/5384697-uhd_1440_2560_25fps.mp4",
        poster: "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&q=80&w=400",
        tag: "NEW"
    },
    {
        id: 4,
        title: "Happy Customer 💯",
        subtitle: "@street_vibes",
        video: "https://videos.pexels.com/video-files/6969727/6969727-uhd_1440_2560_25fps.mp4",
        poster: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&q=80&w=400",
        tag: "REVIEW"
    },
    {
        id: 5,
        title: "Styling Tips 👗",
        subtitle: "How to wear it",
        video: "https://videos.pexels.com/video-files/5537790/5537790-uhd_1440_2560_25fps.mp4",
        poster: "https://images.unsplash.com/photo-1558618666-fcd25c85f82e?auto=format&fit=crop&q=80&w=400",
        tag: "STYLE"
    },
    {
        id: 6,
        title: "Unboxing 📦",
        subtitle: "Fresh delivery",
        video: "https://videos.pexels.com/video-files/6567480/6567480-uhd_1440_2560_30fps.mp4",
        poster: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=400",
        tag: "SHOP"
    }
];

const tagColors = {
    SHOP: "bg-primary text-white",
    REVIEW: "bg-amber-500 text-black",
    NEW: "bg-emerald-500 text-white",
    STYLE: "bg-violet-600 text-white"
};

const ReelCard = ({ reel }) => {
    const videoRef = useRef(null);
    const [isPlaying, setIsPlaying] = useState(false);

    const handleMouseEnter = useCallback(() => {
        if (videoRef.current) {
            videoRef.current.play().catch(() => { });
            setIsPlaying(true);
        }
    }, []);

    const handleMouseLeave = useCallback(() => {
        if (videoRef.current) {
            videoRef.current.pause();
            videoRef.current.currentTime = 0;
            setIsPlaying(false);
        }
    }, []);

    const togglePlay = useCallback((e) => {
        e.stopPropagation();
        if (videoRef.current) {
            if (videoRef.current.paused) {
                videoRef.current.play().catch(() => { });
                setIsPlaying(true);
            } else {
                videoRef.current.pause();
                setIsPlaying(false);
            }
        }
    }, []);

    return (
        <div
            className="relative flex-shrink-0 w-[220px] h-[380px] md:w-[260px] md:h-[440px] rounded-2xl overflow-hidden shadow-xl cursor-pointer group snap-center"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onClick={togglePlay}
        >
            {/* Video */}
            <video
                ref={videoRef}
                className="absolute inset-0 w-full h-full object-cover"
                src={reel.video}
                poster={reel.poster}
                muted
                loop
                playsInline
                preload="none"
            />

            {/* Gradient overlays */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none" />

            {/* Tag badge */}
            <div className="absolute top-3 left-3">
                <span className={`px-3 py-1 text-[10px] font-bold tracking-widest rounded-full ${tagColors[reel.tag]}`}>
                    {reel.tag}
                </span>
            </div>

            {/* Play/Pause indicator */}
            <div className={`absolute inset-0 flex items-center justify-center transition-opacity duration-300 ${isPlaying ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'}`}>
                <div className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30">
                    {isPlaying ? (
                        <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                        </svg>
                    ) : (
                        <svg className="w-6 h-6 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z" />
                        </svg>
                    )}
                </div>
            </div>

            {/* Bottom info */}
            <div className="absolute bottom-0 left-0 right-0 p-4">
                <h4 className="text-white font-bold text-base leading-tight">{reel.title}</h4>
                <p className="text-white/70 text-sm mt-1">{reel.subtitle}</p>
            </div>

            {/* Reel lines indicator (like Instagram) */}
            <div className="absolute top-0 left-0 right-0 p-2 flex gap-1">
                <div className="flex-1 h-[2px] bg-white/40 rounded-full" />
                <div className="flex-1 h-[2px] bg-white/20 rounded-full" />
                <div className="flex-1 h-[2px] bg-white/20 rounded-full" />
            </div>
        </div>
    );
};

const VideoReels = () => {
    const scrollRef = useRef(null);

    const scroll = (direction) => {
        if (scrollRef.current) {
            const scrollAmount = 300;
            scrollRef.current.scrollBy({
                left: direction === 'left' ? -scrollAmount : scrollAmount,
                behavior: 'smooth'
            });
        }
    };

    return (
        <section className="py-16 bg-neutral-950 relative overflow-hidden">
            {/* Subtle background pattern */}
            <div className="absolute inset-0 opacity-5"
                style={{
                    backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
                    backgroundSize: '32px 32px'
                }}
            />

            <div className="container mx-auto px-4 md:px-8 relative">
                {/* Header */}
                <div className="flex items-end justify-between mb-10">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <span className="inline-block w-2 h-2 rounded-full bg-primary animate-pulse" />
                            <span className="text-primary text-xs font-bold tracking-[0.3em] uppercase">Live from our shop</span>
                        </div>
                        <h2 className="text-3xl md:text-4xl font-black text-white tracking-tighter">
                            SHOP REELS & REVIEWS
                        </h2>
                    </div>

                    {/* Desktop scroll arrows */}
                    <div className="hidden md:flex gap-2">
                        <button
                            onClick={() => scroll('left')}
                            className="w-11 h-11 rounded-full border-2 border-white/20 flex items-center justify-center text-white hover:bg-white hover:text-black transition-all duration-300"
                            aria-label="Scroll left"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                        <button
                            onClick={() => scroll('right')}
                            className="w-11 h-11 rounded-full border-2 border-white/20 flex items-center justify-center text-white hover:bg-white hover:text-black transition-all duration-300"
                            aria-label="Scroll right"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Scrollable reels row */}
                <div
                    ref={scrollRef}
                    className="flex gap-5 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-4 -mx-4 px-4"
                >
                    {reelsData.map((reel) => (
                        <ReelCard key={reel.id} reel={reel} />
                    ))}
                </div>

                {/* Swipe hint on mobile */}
                <p className="text-center text-white/30 text-xs mt-4 md:hidden tracking-widest uppercase">
                    ← Swipe to explore →
                </p>
            </div>
        </section>
    );
};

export default VideoReels;
