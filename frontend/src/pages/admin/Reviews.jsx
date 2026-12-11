import { useCallback, useEffect, useState } from "react";
import { Eye, EyeOff, Trash2 } from "lucide-react";
import api, { errorMessage } from "../../lib/api";
import { EmptyRow, Pager, Panel, PanelHeader, TableWrap, Td, Th } from "../../components/admin/Bits";
import Rating from "../../components/ui/Rating";
import { RowSkeleton } from "../../components/ui/Skeleton";
import { dateLong } from "../../lib/format";
import { useToast } from "../../context/ToastContext";
import cn from "../../lib/cn";

const FILTERS = [
    { id: "all", label: "All" },
    { id: "published", label: "Published" },
    { id: "hidden", label: "Hidden" },
];

const Reviews = () => {
    const toast = useToast();

    const [rows, setRows] = useState([]);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [status, setStatus] = useState("all");
    const [loading, setLoading] = useState(true);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const { data } = await api.get("/reviews", { params: { page, limit: 20, status } });
            setRows(data.reviews);
            setPages(data.pages);
            setTotal(data.total);
        } catch (error) {
            toast.error(errorMessage(error, "Could not load the reviews"));
        } finally {
            setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, status]);

    useEffect(() => {
        load();
    }, [load]);

    const setReviewStatus = async (review, next) => {
        try {
            const { data } = await api.put(`/reviews/${review._id}`, { status: next });
            setRows((r) => r.map((x) => (x._id === review._id ? { ...x, status: data.status } : x)));
            toast.success(next === "published" ? "Review published" : "Review hidden");
        } catch (error) {
            toast.error(errorMessage(error, "Could not change that review"));
        }
    };

    const remove = async (review) => {
        if (!window.confirm("Delete this review? This cannot be undone.")) return;
        try {
            await api.delete(`/reviews/${review._id}`);
            toast.success("Review deleted");
            await load();
        } catch (error) {
            toast.error(errorMessage(error, "Could not delete that review"));
        }
    };

    return (
        <>
            <PanelHeader title="REVIEWS" subtitle={`${total} in total`} />

            <Panel>
                <div className="flex gap-2">
                    {FILTERS.map((f) => (
                        <button
                            key={f.id}
                            type="button"
                            onClick={() => {
                                setPage(1);
                                setStatus(f.id);
                            }}
                            className={cn("chip", status === f.id && "chip-active")}
                            aria-pressed={status === f.id}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>

                <div className="mt-3">
                    {loading ? (
                        <RowSkeleton rows={5} />
                    ) : (
                        <TableWrap>
                            <thead>
                                <tr>
                                    <Th>Review</Th>
                                    <Th>Product</Th>
                                    <Th>Rating</Th>
                                    <Th>State</Th>
                                    <Th className="text-right">Actions</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.length === 0 && <EmptyRow colSpan={5} message="No reviews here." />}
                                {rows.map((review) => (
                                    <tr key={review._id}>
                                        <Td>
                                            <p className="font-semibold">
                                                {review.name}
                                                {review.verifiedPurchase && (
                                                    <span className="ml-2 rounded-full bg-primary-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-primary">
                                                        Verified
                                                    </span>
                                                )}
                                            </p>
                                            {review.title && <p className="text-xs font-semibold">{review.title}</p>}
                                            <p className="mt-0.5 max-w-md text-xs leading-relaxed text-muted">{review.comment}</p>
                                            <p className="mt-0.5 text-[11px] text-muted">{dateLong(review.createdAt)}</p>
                                        </Td>
                                        <Td className="text-xs">{review.productId?.name || "—"}</Td>
                                        <Td>
                                            <Rating value={review.rating} size={13} />
                                        </Td>
                                        <Td>
                                            <span
                                                className={cn(
                                                    "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                                                    review.status === "published"
                                                        ? "bg-primary text-white"
                                                        : "bg-surface-alt text-muted"
                                                )}
                                            >
                                                {review.status}
                                            </span>
                                        </Td>
                                        <Td className="text-right">
                                            <div className="inline-flex gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setReviewStatus(
                                                            review,
                                                            review.status === "published" ? "hidden" : "published"
                                                        )
                                                    }
                                                    className="btn-outline text-xs"
                                                >
                                                    {review.status === "published" ? <EyeOff size={13} /> : <Eye size={13} />}
                                                    {review.status === "published" ? "Hide" : "Publish"}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => remove(review)}
                                                    className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-primary-50 hover:text-primary"
                                                    aria-label="Delete this review"
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </TableWrap>
                    )}
                </div>

                <Pager page={page} pages={pages} onChange={setPage} />
            </Panel>
        </>
    );
};

export default Reviews;
