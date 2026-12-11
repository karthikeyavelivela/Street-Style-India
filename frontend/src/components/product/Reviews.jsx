import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import api, { errorMessage } from "../../lib/api";
import Rating from "../ui/Rating";
import { dateLong } from "../../lib/format";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { Skeleton } from "../ui/Skeleton";

const StarPicker = ({ value, onChange }) => (
    <div className="flex gap-1" role="radiogroup" aria-label="Your rating">
        {[1, 2, 3, 4, 5].map((n) => (
            <button
                key={n}
                type="button"
                role="radio"
                aria-checked={value === n}
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                onClick={() => onChange(n)}
                className="flex h-11 w-11 items-center justify-center"
            >
                <Star size={24} className={n <= value ? "fill-primary text-primary" : "fill-line text-line"} />
            </button>
        ))}
    </div>
);

const Reviews = ({ productId, ratingAverage, ratingCount }) => {
    const { isAuthenticated } = useAuth();
    const toast = useToast();

    const [reviews, setReviews] = useState([]);
    const [breakdown, setBreakdown] = useState({});
    const [loading, setLoading] = useState(true);
    const [eligibility, setEligibility] = useState({ canReview: false, reason: null });
    const [form, setForm] = useState({ rating: 5, title: "", comment: "" });
    const [saving, setSaving] = useState(false);

    const load = async () => {
        try {
            const { data } = await api.get("/reviews", { params: { productId, limit: 20 } });
            setReviews(data.reviews || []);
            setBreakdown(data.breakdown || {});
        } catch {
            /* reviews are not critical to the page */
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        setLoading(true);
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [productId]);

    useEffect(() => {
        if (!isAuthenticated) {
            setEligibility({ canReview: false, reason: "Sign in to review a product you bought" });
            return;
        }
        api.get(`/reviews/can-review/${productId}`)
            .then(({ data }) => setEligibility(data))
            .catch(() => setEligibility({ canReview: false, reason: null }));
    }, [isAuthenticated, productId]);

    const submit = async (event) => {
        event.preventDefault();
        if (form.comment.trim().length < 5) {
            toast.error("Write a few words about the product");
            return;
        }
        setSaving(true);
        try {
            await api.post("/reviews", { productId, ...form });
            toast.success("Thanks — your review is live");
            setForm({ rating: 5, title: "", comment: "" });
            setEligibility({ canReview: false, reason: "You have already reviewed this product" });
            await load();
        } catch (error) {
            toast.error(errorMessage(error, "Could not save your review"));
        } finally {
            setSaving(false);
        }
    };

    const total = Object.values(breakdown).reduce((a, b) => a + b, 0) || ratingCount || 0;

    return (
        <section aria-labelledby="reviews-heading" className="border-t border-line pt-8">
            <h2 id="reviews-heading" className="font-display text-xl">
                REVIEWS
            </h2>

            <div className="mt-4 grid gap-6 md:grid-cols-[220px_1fr]">
                <div className="card p-4">
                    <p className="text-3xl font-extrabold">{Number(ratingAverage || 0).toFixed(1)}</p>
                    <Rating value={ratingAverage} count={ratingCount} showCount={false} />
                    <p className="mt-1 text-xs text-muted">{total} review{total === 1 ? "" : "s"}</p>

                    <ul className="mt-3 space-y-1.5">
                        {[5, 4, 3, 2, 1].map((star) => {
                            const value = breakdown[star] || 0;
                            const pct = total ? Math.round((value / total) * 100) : 0;
                            return (
                                <li key={star} className="flex items-center gap-2 text-xs">
                                    <span className="w-6 text-muted">{star}★</span>
                                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                                        <span className="block h-full bg-primary" style={{ width: `${pct}%` }} />
                                    </span>
                                    <span className="w-6 text-right tabular-nums text-muted">{value}</span>
                                </li>
                            );
                        })}
                    </ul>
                </div>

                <div>
                    {eligibility.canReview ? (
                        <form onSubmit={submit} className="card mb-5 p-4">
                            <h3 className="text-sm font-bold uppercase tracking-wider">Write a review</h3>
                            <StarPicker value={form.rating} onChange={(rating) => setForm((f) => ({ ...f, rating }))} />
                            <label className="label mt-3" htmlFor="review-title">
                                Headline (optional)
                            </label>
                            <input
                                id="review-title"
                                value={form.title}
                                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                                className="field"
                                maxLength={120}
                                placeholder="Great fit"
                            />
                            <label className="label mt-3" htmlFor="review-comment">
                                Your review
                            </label>
                            <textarea
                                id="review-comment"
                                value={form.comment}
                                onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
                                className="field min-h-24 py-3"
                                maxLength={2000}
                                placeholder="How does it fit? How is the fabric?"
                                required
                            />
                            <button type="submit" className="btn-primary mt-3" disabled={saving}>
                                {saving ? "Posting…" : "Post review"}
                            </button>
                        </form>
                    ) : (
                        eligibility.reason && (
                            <p className="mb-5 rounded-xl bg-surface-alt px-4 py-3 text-xs text-muted">
                                {eligibility.reason}
                            </p>
                        )
                    )}

                    {loading ? (
                        <div className="space-y-3">
                            <Skeleton className="h-20 w-full rounded-xl" />
                            <Skeleton className="h-20 w-full rounded-xl" />
                        </div>
                    ) : reviews.length === 0 ? (
                        <p className="text-sm text-muted">No reviews yet. Be the first once your order arrives.</p>
                    ) : (
                        <ul className="space-y-4">
                            {reviews.map((review) => (
                                <li key={review._id} className="border-b border-line pb-4 last:border-0">
                                    <div className="flex items-center justify-between gap-3">
                                        <Rating value={review.rating} showCount={false} size={13} />
                                        <span className="text-xs text-muted">{dateLong(review.createdAt)}</span>
                                    </div>
                                    {review.title && <p className="mt-1.5 text-sm font-bold">{review.title}</p>}
                                    <p className="mt-1 text-sm leading-relaxed text-muted">{review.comment}</p>
                                    <p className="mt-1.5 text-xs font-semibold">
                                        {review.name}
                                        {review.verifiedPurchase && (
                                            <span className="ml-2 font-medium text-primary">Verified purchase</span>
                                        )}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </section>
    );
};

export default Reviews;
