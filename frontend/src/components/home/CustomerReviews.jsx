import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Quote } from "lucide-react";
import api from "../../lib/api";
import Rating from "../ui/Rating";
import { Skeleton } from "../ui/Skeleton";

const CustomerReviews = ({ sectionData }) => {
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        api.get("/reviews", { params: { limit: 6 } })
            .then(({ data }) => {
                if (!cancelled) setReviews((data.reviews || []).filter((r) => r.rating >= 4));
            })
            .catch(() => {})
            .finally(() => !cancelled && setLoading(false));
        return () => {
            cancelled = true;
        };
    }, []);

    if (loading) {
        return (
            <section className="section">
                <div className="shell grid gap-3 sm:grid-cols-3">
                    {[0, 1, 2].map((i) => (
                        <Skeleton key={i} className="h-32 w-full rounded-[var(--radius-card)]" />
                    ))}
                </div>
            </section>
        );
    }

    if (reviews.length === 0) return null;

    return (
        <section className="section" aria-labelledby="home-reviews-heading">
            <div className="shell">
                <h2 id="home-reviews-heading" className="font-display text-xl sm:text-2xl">
                    {sectionData?.title || "WHAT YOU SAID"}
                </h2>

                <div className="no-scrollbar -mx-4 mt-5 flex snap-x gap-3 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-5 lg:px-0">
                    {reviews.slice(0, 6).map((review) => (
                        <figure
                            key={review._id}
                            className="card w-[78%] shrink-0 snap-start p-4 sm:w-[46%] lg:w-auto"
                        >
                            <Quote size={18} className="text-primary-200" aria-hidden="true" />
                            <Rating value={review.rating} showCount={false} size={12} className="mt-2" />
                            <blockquote className="mt-2 line-clamp-4 text-sm leading-relaxed text-muted">
                                {review.comment}
                            </blockquote>
                            <figcaption className="mt-3 text-xs font-bold">
                                {review.name}
                                {review.productId?.name && (
                                    <Link
                                        to={`/product/${review.productId.slug || review.productId._id}`}
                                        className="ml-1 font-medium text-muted hover:text-primary"
                                    >
                                        on {review.productId.name}
                                    </Link>
                                )}
                            </figcaption>
                        </figure>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default CustomerReviews;
