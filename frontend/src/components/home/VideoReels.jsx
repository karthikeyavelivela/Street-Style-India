import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Play, Volume2, VolumeX } from "lucide-react";
import Img from "../ui/Img";

/**
 * Reels row. Videos are Cloudinary URLs set in /admin/sections — nothing heavy
 * is bundled with the site, and each clip only loads when it is played.
 */
/** A reel with a poster but no clip yet: a still look that links to the shop. */
const LookCard = ({ reel }) => (
    <div className="relative w-[64%] shrink-0 snap-start overflow-hidden rounded-[var(--radius-card)] bg-ink sm:w-[40%] lg:w-auto">
        <Link to={reel.link || "/shop"} className="block">
            <div className="relative aspect-[9/16]">
                <Img
                    src={reel.poster}
                    alt={reel.title || "Street style look"}
                    width={500}
                    height={890}
                    wrapperClassName="absolute inset-0"
                    className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 to-transparent p-3">
                    <p className="text-xs font-bold text-white">{reel.title}</p>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-white/80">Shop this look</p>
                </div>
            </div>
        </Link>
    </div>
);

const Reel = ({ reel }) => {
    const videoRef = useRef(null);
    const [playing, setPlaying] = useState(false);
    const [muted, setMuted] = useState(true);

    const toggle = () => {
        const video = videoRef.current;
        if (!video) return;
        if (video.paused) {
            video.play();
            setPlaying(true);
        } else {
            video.pause();
            setPlaying(false);
        }
    };

    return (
        <div className="relative w-[64%] shrink-0 snap-start overflow-hidden rounded-[var(--radius-card)] bg-ink sm:w-[40%] lg:w-auto">
            <div className="relative aspect-[9/16]">
                <video
                    ref={videoRef}
                    src={reel.video}
                    poster={reel.poster}
                    muted={muted}
                    loop
                    playsInline
                    // No autoplay and no preload: the clip costs nothing until tapped.
                    preload="none"
                    className="h-full w-full object-cover"
                    onPause={() => setPlaying(false)}
                />

                {!playing && (
                    <button
                        type="button"
                        onClick={toggle}
                        className="absolute inset-0 flex items-center justify-center bg-ink/25"
                        aria-label={`Play ${reel.title || "reel"}`}
                    >
                        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface/90 text-ink">
                            <Play size={22} className="ml-0.5" />
                        </span>
                    </button>
                )}

                {playing && (
                    <>
                        <button
                            type="button"
                            onClick={toggle}
                            className="absolute inset-0"
                            aria-label="Pause video"
                        />
                        <button
                            type="button"
                            onClick={() => setMuted((m) => !m)}
                            className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-full bg-ink/60 text-surface"
                            aria-label={muted ? "Unmute" : "Mute"}
                        >
                            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                        </button>
                    </>
                )}

                {reel.title && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 to-transparent p-3">
                        <p className="text-xs font-bold text-white">{reel.title}</p>
                    </div>
                )}
            </div>

            {reel.link && (
                <Link
                    to={reel.link}
                    className="block bg-surface px-3 py-2.5 text-center text-xs font-bold uppercase tracking-wider hover:text-primary"
                >
                    Shop this look
                </Link>
            )}
        </div>
    );
};

const VideoReels = ({ sectionData }) => {
    const reels = (sectionData?.reels || []).filter((r) => r?.video || r?.poster);

    // Nothing configured yet: show the look-book strip instead of an empty row.
    if (reels.length === 0) {
        const posters = (sectionData?.config?.posters || []).filter(Boolean);
        if (posters.length === 0) return null;
        return (
            <section className="section" aria-labelledby="reels-heading">
                <div className="shell">
                    <h2 id="reels-heading" className="font-display text-xl sm:text-2xl">
                        {sectionData?.title || "ON THE STREET"}
                    </h2>
                    <div className="no-scrollbar -mx-4 mt-5 flex snap-x gap-3 overflow-x-auto px-4">
                        {posters.map((poster, i) => (
                            <Img
                                key={i}
                                src={poster}
                                alt=""
                                width={500}
                                height={890}
                                wrapperClassName="aspect-[9/16] w-[64%] shrink-0 snap-start rounded-[var(--radius-card)] sm:w-[40%]"
                            />
                        ))}
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section className="section" aria-labelledby="reels-heading">
            <div className="shell">
                <h2 id="reels-heading" className="font-display text-xl sm:text-2xl">
                    {sectionData?.title || "ON THE STREET"}
                </h2>
                {sectionData?.subtitle && <p className="mt-1 text-sm text-muted">{sectionData.subtitle}</p>}

                <div className="no-scrollbar -mx-4 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-5 lg:px-0">
                    {reels.map((reel, i) =>
                        reel.video ? (
                            <Reel key={`${reel.video}-${i}`} reel={reel} />
                        ) : (
                            <LookCard key={`${reel.poster}-${i}`} reel={reel} />
                        )
                    )}
                </div>
            </div>
        </section>
    );
};

export default VideoReels;
