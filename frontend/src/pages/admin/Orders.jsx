import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Printer, Search } from "lucide-react";
import api, { errorMessage } from "../../lib/api";
import { EmptyRow, Pager, Panel, PanelHeader, TableWrap, Td, Th } from "../../components/admin/Bits";
import StatusBadge from "../../components/order/StatusBadge";
import StatusTimeline from "../../components/order/StatusTimeline";
import Img from "../../components/ui/Img";
import { RowSkeleton } from "../../components/ui/Skeleton";
import { dateLong, dateTime, money } from "../../lib/format";
import { useToast } from "../../context/ToastContext";

const STATUSES = ["Placed", "Packed", "Shipped", "Delivered", "Cancelled", "Returned"];
const NEXT = {
    Placed: ["Packed", "Cancelled"],
    Packed: ["Shipped", "Cancelled"],
    Shipped: ["Delivered", "Returned"],
    Delivered: ["Returned"],
    Cancelled: [],
    Returned: [],
};

const Orders = () => {
    const toast = useToast();

    const [rows, setRows] = useState([]);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [status, setStatus] = useState("");
    const [keyword, setKeyword] = useState("");
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [loading, setLoading] = useState(true);
    const [open, setOpen] = useState(null);
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const { data } = await api.get("/orders", {
                params: {
                    page,
                    limit: 20,
                    status: status || undefined,
                    keyword: keyword || undefined,
                    from: from || undefined,
                    to: to || undefined,
                },
            });
            setRows(data.orders);
            setPages(data.pages);
            setTotal(data.total);
        } catch (error) {
            toast.error(errorMessage(error, "Could not load the orders"));
        } finally {
            setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, status, keyword, from, to]);

    useEffect(() => {
        load();
    }, [load]);

    const changeStatus = async (order, next) => {
        setBusy(true);
        try {
            const { data } = await api.put(`/orders/${order._id}/status`, { status: next });
            setRows((r) => r.map((o) => (o._id === data._id ? data : o)));
            if (open?._id === data._id) setOpen(data);
            toast.success(`Order #${data.orderNumber} is now ${next}`);
        } catch (error) {
            toast.error(errorMessage(error, "Could not change that status"));
        } finally {
            setBusy(false);
        }
    };

    const markPaid = async (order) => {
        try {
            const { data } = await api.put(`/orders/${order._id}/payment`, { paymentStatus: "Paid" });
            setRows((r) => r.map((o) => (o._id === data._id ? data : o)));
            if (open?._id === data._id) setOpen(data);
            toast.success("Marked as paid");
        } catch (error) {
            toast.error(errorMessage(error, "Could not mark that as paid"));
        }
    };

    const answerCancellation = async (order, decision) => {
        try {
            const { data } = await api.put(`/orders/${order._id}/cancel-response`, { decision });
            setRows((r) => r.map((o) => (o._id === data._id ? data : o)));
            if (open?._id === data._id) setOpen(data);
            toast.success(`Cancellation ${decision.toLowerCase()}`);
        } catch (error) {
            toast.error(errorMessage(error, "Could not answer that request"));
        }
    };

    if (open) {
        return (
            <>
                <PanelHeader title={`ORDER #${open.orderNumber}`} subtitle={dateLong(open.createdAt)}>
                    <button type="button" onClick={() => setOpen(null)} className="btn-outline text-xs">
                        <ArrowLeft size={14} /> Back to list
                    </button>
                    <button type="button" onClick={() => window.print()} className="btn-outline text-xs">
                        <Printer size={14} /> Print
                    </button>
                </PanelHeader>

                <div className="grid gap-3 lg:grid-cols-[1fr_320px]">
                    <div className="space-y-3">
                        <Panel title="Items">
                            <ul className="divide-y divide-line">
                                {open.items.map((item, index) => (
                                    <li key={index} className="flex gap-3 py-2.5">
                                        <Img
                                            src={item.image}
                                            alt={item.name}
                                            width={100}
                                            height={130}
                                            sizes="48px"
                                            wrapperClassName="h-16 w-12 shrink-0 rounded"
                                        />
                                        <div className="min-w-0 flex-1 text-sm">
                                            <p className="line-clamp-1 font-semibold">{item.name}</p>
                                            <p className="text-[11px] text-muted">
                                                {item.color} · {item.size} · Qty {item.quantity}
                                            </p>
                                        </div>
                                        <p className="text-sm font-bold tabular-nums">{money(item.lineTotal)}</p>
                                    </li>
                                ))}
                            </ul>

                            <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
                                <div className="flex justify-between">
                                    <dt className="text-muted">Items</dt>
                                    <dd className="tabular-nums">{money(open.itemsTotal)}</dd>
                                </div>
                                <div className="flex justify-between">
                                    <dt className="text-muted">Shipping</dt>
                                    <dd className="tabular-nums">{money(open.shippingFee)}</dd>
                                </div>
                                <div className="flex justify-between font-bold">
                                    <dt>Total</dt>
                                    <dd className="tabular-nums">{money(open.totalAmount)}</dd>
                                </div>
                            </dl>
                        </Panel>

                        <Panel title="Status history">
                            <StatusTimeline status={open.status} history={open.statusHistory} />
                        </Panel>
                    </div>

                    <div className="space-y-3">
                        <Panel title="Move this order on">
                            <div className="flex items-center gap-2">
                                <StatusBadge status={open.status} />
                                <span className="text-xs text-muted">{open.paymentStatus}</span>
                            </div>
                            <div className="mt-3 flex flex-col gap-2">
                                {NEXT[open.status].length === 0 && (
                                    <p className="text-xs text-muted">This order is finished — no further moves.</p>
                                )}
                                {NEXT[open.status].map((next) => (
                                    <button
                                        key={next}
                                        type="button"
                                        onClick={() => changeStatus(open, next)}
                                        disabled={busy}
                                        className="btn-primary text-xs"
                                    >
                                        Mark {next}
                                    </button>
                                ))}
                                {open.paymentStatus !== "Paid" && (
                                    <button type="button" onClick={() => markPaid(open)} className="btn-outline text-xs">
                                        Mark payment received
                                    </button>
                                )}
                            </div>

                            {open.cancellationStatus === "Requested" && (
                                <div className="mt-3 rounded-xl bg-primary-50 p-2.5">
                                    <p className="text-xs font-bold text-primary">Cancellation requested</p>
                                    {open.cancellationReason && (
                                        <p className="mt-0.5 text-[11px] text-ink/70">{open.cancellationReason}</p>
                                    )}
                                    <div className="mt-2 flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => answerCancellation(open, "Accepted")}
                                            className="btn-primary text-xs"
                                        >
                                            Accept
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => answerCancellation(open, "Rejected")}
                                            className="btn-outline text-xs"
                                        >
                                            Reject
                                        </button>
                                    </div>
                                </div>
                            )}
                        </Panel>

                        <Panel title="Customer">
                            <p className="text-sm font-semibold">{open.userId?.name || open.shippingAddress.fullName}</p>
                            {open.userId?.email && <p className="text-xs text-muted">{open.userId.email}</p>}
                            <address className="mt-2 text-xs not-italic leading-relaxed text-muted">
                                {open.shippingAddress.addressLine1}
                                {open.shippingAddress.addressLine2 ? `, ${open.shippingAddress.addressLine2}` : ""}
                                <br />
                                {open.shippingAddress.city}, {open.shippingAddress.state} {open.shippingAddress.pincode}
                                <br />
                                {open.shippingAddress.phone}
                            </address>
                            <p className="mt-2 text-[11px] text-muted">
                                Placed {dateTime(open.createdAt)} · {open.paymentMethod}
                            </p>
                        </Panel>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            <PanelHeader title="ORDERS" subtitle={`${total} orders`} />

            <Panel>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="relative">
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                        <input
                            className="field pl-9"
                            placeholder="Order number, name, email"
                            value={keyword}
                            onChange={(e) => {
                                setPage(1);
                                setKeyword(e.target.value);
                            }}
                        />
                    </div>
                    <select
                        className="field"
                        value={status}
                        onChange={(e) => {
                            setPage(1);
                            setStatus(e.target.value);
                        }}
                    >
                        <option value="">Every status</option>
                        {STATUSES.map((s) => (
                            <option key={s} value={s}>
                                {s}
                            </option>
                        ))}
                    </select>
                    <input
                        type="date"
                        className="field"
                        value={from}
                        onChange={(e) => {
                            setPage(1);
                            setFrom(e.target.value);
                        }}
                        aria-label="From date"
                    />
                    <input
                        type="date"
                        className="field"
                        value={to}
                        onChange={(e) => {
                            setPage(1);
                            setTo(e.target.value);
                        }}
                        aria-label="To date"
                    />
                </div>

                <div className="mt-3">
                    {loading ? (
                        <RowSkeleton rows={5} />
                    ) : (
                        <TableWrap>
                            <thead>
                                <tr>
                                    <Th>Order</Th>
                                    <Th>Customer</Th>
                                    <Th>Items</Th>
                                    <Th>Total</Th>
                                    <Th>Payment</Th>
                                    <Th>Status</Th>
                                    <Th className="text-right">Open</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.length === 0 && <EmptyRow colSpan={7} message="No orders matched." />}
                                {rows.map((order) => (
                                    <tr key={order._id}>
                                        <Td>
                                            <span className="font-semibold">#{order.orderNumber}</span>
                                            <span className="block text-[11px] text-muted">{dateLong(order.createdAt)}</span>
                                        </Td>
                                        <Td className="text-xs">
                                            {order.userId?.name || order.shippingAddress?.fullName}
                                            <span className="block text-muted">{order.shippingAddress?.city}</span>
                                        </Td>
                                        <Td className="tabular-nums">{order.items.length}</Td>
                                        <Td className="tabular-nums">{money(order.totalAmount)}</Td>
                                        <Td className="text-xs">
                                            {order.paymentMethod}
                                            <span className="block text-muted">{order.paymentStatus}</span>
                                        </Td>
                                        <Td>
                                            <StatusBadge status={order.status} />
                                            {order.cancellationStatus === "Requested" && (
                                                <span className="mt-1 block text-[10px] font-bold uppercase text-primary">
                                                    Cancel asked
                                                </span>
                                            )}
                                        </Td>
                                        <Td className="text-right">
                                            <button type="button" onClick={() => setOpen(order)} className="btn-outline text-xs">
                                                Open
                                            </button>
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

export default Orders;
