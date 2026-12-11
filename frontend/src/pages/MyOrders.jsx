import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Package, ChevronRight } from "lucide-react";
import api, { errorMessage } from "../lib/api";
import Seo from "../components/ui/Seo";
import Img from "../components/ui/Img";
import EmptyState from "../components/ui/EmptyState";
import { RowSkeleton } from "../components/ui/Skeleton";
import StatusBadge from "../components/order/StatusBadge";
import { dateLong, money } from "../lib/format";
import { useToast } from "../context/ToastContext";

const MyOrders = () => {
    const toast = useToast();
    const [orders, setOrders] = useState([]);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);

        api.get("/orders/my", { params: { page, limit: 10 } })
            .then(({ data }) => {
                if (cancelled) return;
                setOrders((prev) => (page === 1 ? data.orders : [...prev, ...data.orders]));
                setPages(data.pages || 1);
            })
            .catch((error) => !cancelled && toast.error(errorMessage(error, "Could not load your orders")))
            .finally(() => !cancelled && setLoading(false));

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page]);

    return (
        <>
            <Seo title="My orders" noIndex />

            <div className="shell px-4 py-6 sm:px-6 lg:px-8">
                <h1 className="font-display text-2xl sm:text-3xl">MY ORDERS</h1>

                {loading && orders.length === 0 ? (
                    <div className="mt-6">
                        <RowSkeleton rows={3} />
                    </div>
                ) : orders.length === 0 ? (
                    <EmptyState
                        icon={Package}
                        title="No orders yet"
                        message="Once you place an order it shows up here with live status."
                        actionLabel="Start shopping"
                        actionTo="/shop"
                    />
                ) : (
                    <>
                        <ul className="mt-5 space-y-3">
                            {orders.map((order) => (
                                <li key={order._id}>
                                    <Link
                                        to={`/order/${order._id}`}
                                        className="card flex items-center gap-3 p-3.5 transition-colors hover:border-muted sm:gap-4"
                                    >
                                        <div className="flex shrink-0 -space-x-3">
                                            {order.items.slice(0, 3).map((item, index) => (
                                                <Img
                                                    key={index}
                                                    src={item.image}
                                                    alt={item.name}
                                                    width={120}
                                                    height={150}
                                                    sizes="56px"
                                                    wrapperClassName="h-16 w-14 rounded-lg ring-2 ring-surface"
                                                />
                                            ))}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-sm font-bold">#{order.orderNumber}</span>
                                                <StatusBadge status={order.status} />
                                            </div>
                                            <p className="mt-1 line-clamp-1 text-xs text-muted">
                                                {order.items.map((i) => i.name).join(", ")}
                                            </p>
                                            <p className="mt-0.5 text-xs text-muted">
                                                {dateLong(order.createdAt)} · {money(order.totalAmount)} ·{" "}
                                                {order.paymentMethod === "COD" ? "Cash on Delivery" : "Paid online"}
                                            </p>
                                        </div>

                                        <ChevronRight size={18} className="shrink-0 text-muted" />
                                    </Link>
                                </li>
                            ))}
                        </ul>

                        {page < pages && (
                            <div className="mt-6 text-center">
                                <button
                                    type="button"
                                    onClick={() => setPage((p) => p + 1)}
                                    className="btn-outline"
                                    disabled={loading}
                                >
                                    {loading ? "Loading…" : "Load older orders"}
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </>
    );
};

export default MyOrders;
