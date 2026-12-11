import { useState } from "react";
import cn from "../../lib/cn";
import { imageSrcSet, imageUrl } from "../../lib/cloudinary";

/**
 * Lazy, responsive image. Asks the CDN for the right size in a modern format
 * and fades in, so a slow connection never shows a half-painted photo.
 */
const Img = ({
    src,
    alt,
    width = 600,
    height,
    sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 320px",
    className,
    wrapperClassName,
    priority = false,
    ...rest
}) => {
    const [loaded, setLoaded] = useState(false);
    const [failed, setFailed] = useState(false);

    if (!src || failed) {
        return (
            <div
                className={cn(
                    "flex items-center justify-center bg-surface-alt text-[10px] font-semibold uppercase tracking-wider text-muted",
                    wrapperClassName,
                    className
                )}
                aria-hidden={alt ? undefined : "true"}
            >
                {alt ? "No image" : ""}
            </div>
        );
    }

    return (
        <div className={cn("relative overflow-hidden bg-surface-alt", wrapperClassName)}>
            <img
                src={imageUrl(src, { width, height })}
                srcSet={imageSrcSet(src, [320, 480, 640, 900, 1200], { height })}
                sizes={sizes}
                alt={alt || ""}
                loading={priority ? "eager" : "lazy"}
                fetchPriority={priority ? "high" : "auto"}
                decoding="async"
                onLoad={() => setLoaded(true)}
                onError={() => setFailed(true)}
                className={cn(
                    "h-full w-full object-cover transition-opacity duration-500",
                    loaded ? "opacity-100" : "opacity-0",
                    className
                )}
                {...rest}
            />
            {!loaded && <div className="absolute inset-0 animate-shimmer bg-line" aria-hidden="true" />}
        </div>
    );
};

export default Img;
