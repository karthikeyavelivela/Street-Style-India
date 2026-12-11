const SITE = "Street Style India";
const DEFAULT_IMAGE = "/logo.png";

/**
 * Page metadata. React 19 hoists <title>, <meta> and <link> out of components
 * into <head>, so no helmet library is needed.
 */
const Seo = ({
    title,
    description = "Heavyweight hoodies, oversized tees and streetwear made in India. Free shipping over ₹999.",
    image = DEFAULT_IMAGE,
    type = "website",
    canonical,
    noIndex = false,
    product,
}) => {
    const fullTitle = title ? `${title} | ${SITE}` : `${SITE} | Oversized Tees, Hoodies & Streetwear`;
    const url = canonical || (typeof window !== "undefined" ? window.location.href : undefined);
    const absoluteImage =
        image?.startsWith("http") || typeof window === "undefined"
            ? image
            : `${window.location.origin}${image}`;

    return (
        <>
            <title>{fullTitle}</title>
            <meta name="description" content={description} />
            {noIndex && <meta name="robots" content="noindex, nofollow" />}
            {url && <link rel="canonical" href={url} />}

            <meta property="og:site_name" content={SITE} />
            <meta property="og:title" content={fullTitle} />
            <meta property="og:description" content={description} />
            <meta property="og:type" content={type} />
            {absoluteImage && <meta property="og:image" content={absoluteImage} />}
            {url && <meta property="og:url" content={url} />}

            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:title" content={fullTitle} />
            <meta name="twitter:description" content={description} />
            {absoluteImage && <meta name="twitter:image" content={absoluteImage} />}

            {/* Product rich results: price, availability and rating in Google. */}
            {product && (
                <script type="application/ld+json">
                    {JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "Product",
                        name: product.name,
                        description: product.description,
                        image: product.images,
                        brand: { "@type": "Brand", name: SITE },
                        sku: product.sku || product._id,
                        offers: {
                            "@type": "Offer",
                            priceCurrency: "INR",
                            price: product.finalPrice ?? product.price,
                            availability:
                                (product.availableStock ?? 0) > 0
                                    ? "https://schema.org/InStock"
                                    : "https://schema.org/OutOfStock",
                            url,
                        },
                        ...(product.ratingCount
                            ? {
                                  aggregateRating: {
                                      "@type": "AggregateRating",
                                      ratingValue: product.ratingAverage,
                                      reviewCount: product.ratingCount,
                                  },
                              }
                            : {}),
                    })}
                </script>
            )}
        </>
    );
};

export default Seo;
