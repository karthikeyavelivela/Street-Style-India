import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, FileText, Loader2 } from "lucide-react";
import api, { errorMessage } from "../lib/api";
import Seo from "../components/ui/Seo";
import Img from "../components/ui/Img";
import StatusBadge from "../components/order/StatusBadge";
import StatusTimeline from "../components/order/StatusTimeline";
import { RowSkeleton } from "../components/ui/Skeleton";
import { dateLong, money } from "../lib/format";
import { useToast } from "../context/ToastContext";

const OrderDetails = () => {
    const { id } = useParams();
    const [params] = useSearchParams();
    const toast = useToast();

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [cancelling, setCancelling] = useState(false);
    const justPlaced = params.get("placed") === "1";

    const load = async () => {
        try {
            const { data } = await api.get(`/orders/${id}`);
            setOrder(data);
        } catch (error) {
            toast.error(errorMessage(error, "Could not load that order"));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const requestCancellation = async () => {
        setCancelling(true);
        try {
            const { data } = await api.post(`/orders/${id}/cancel-request`, {});
            setOrder(data);
            toast.success("Cancellation requested. Our team will confirm shortly.");
        } catch (error) {
            toast.error(errorMessage(error, "Could not request a cancellation"));
        } finally {
            setCancelling(false);
        }
    };

    const openInvoice = async () => {
        try {
            const { data } = await api.get(`/orders/${id}/invoice`);
            const win = window.open("", "_blank");
            if (!win) return toast.error("Allow pop-ups to print the invoice");
            win.document.write(buildInvoiceHtml(data));
            win.document.close();
            win.focus();
            win.print();
        } catch (error) {
            toast.error(errorMessage(error, "Could not build the invoice"));
        }
    };

    if (loading) {
        return (
            <div className="shell px-4 py-6 sm:px-6 lg:px-8">
                <RowSkeleton rows={4} />
            </div>
        );
    }

    if (!order) {
        return (
            <div className="shell px-4 py-16 text-center">
                <h1 className="font-display text-2xl">ORDER NOT FOUND</h1>
                <Link to="/my-orders" className="btn-primary mt-6">
                    Back to my orders
                </Link>
            </div>
        );
    }

    const canCancel = ["Placed", "Packed"].includes(order.status) && order.cancellationStatus === "None";

    return (
        <>
            <Seo title={`Order #${order.orderNumber}`} noIndex />

            <div className="shell px-4 py-6 sm:px-6 lg:px-8">
                <Link to="/my-orders" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink">
                    <ArrowLeft size={14} /> My orders
                </Link>

                {justPlaced && (
                    <div className="mt-3 flex items-start gap-3 rounded-xl border border-primary/30 bg-primary-50 p-4">
                        <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-primary" />
                        <div>
                            <p className="font-bold text-primary">Order confirmed</p>
                            <p className="mt-0.5 text-sm text-ink/80">
                                Thanks! We have your order #{order.orderNumber}
                                {order.paymentMethod === "COD"
                                    ? " — pay the courier on delivery."
                                    : " and your payment."}
                            </p>
                        </div>
                    </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-3">
                    <h1 className="font-display text-2xl sm:text-3xl">ORDER #{order.orderNumber}</h1>
                    <StatusBadge status={order.status} />
                </div>
                <p className="mt-1 text-sm text-muted">Placed on {dateLong(order.createdAt)}</p>

                <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_340px]">
                    <div>
                        <section aria-labelledby="timeline-heading">
                            <h2 id="timeline-heading" className="text-sm font-bold uppercase tracking-wider">
                                Status
                            </h2>
                            <div className="mt-3">
                                <StatusTimeline status={order.status} history={order.statusHistory} />
                            </div>
                        </section>

                        {order.cancellationStatus !== "None" && (
                            <p className="rounded-xl bg-surface-alt px-3 py-2.5 text-sm">
                                Cancellation {order.cancellationStatus.toLowerCase()}
                                {order.cancellationReason ? ` — ${order.cancellationReason}` : ""}
                            </p>
                        )}

                        <section className="mt-8" aria-labelledby="items-heading">
                            <h2 id="items-heading" className="text-sm font-bold uppercase tracking-wider">
                                Items ({order.items.length})
                            </h2>
                            <ul className="mt-3 divide-y divide-line border-y border-line">
                                {order.items.map((item, index) => (
                                    <li key={index} className="flex gap-3 py-3.5">
                                        <Link to={`/product/${item.slug || item.productId}`} className="shrink-0">
                                            <Img
                                                src={item.image}
                                                alt={item.name}
                                                width={160}
                                                height={200}
                                                sizes="72px"
                                                wrapperClassName="h-24 w-[72px] rounded-lg"
                                            />
                                        </Link>
                                        <div className="min-w-0 flex-1">
                                            <Link
                                                to={`/product/${item.slug || item.productId}`}
                                                className="line-clamp-2 text-sm font-semibold hover:text-primary"
                                            >
                                                {item.name}
                                            </Link>
                                            <p className="mt-0.5 text-xs text-muted">
                                                {item.color} · Size {item.size} · Qty {item.quantity}
                                            </p>
                                            <p className="mt-1 text-sm font-bold">{money(item.lineTotal)}</p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    </div>

                    <aside className="space-y-4">
                        <div className="card p-4">
                            <h2 className="text-sm font-bold uppercase tracking-wider">Payment</h2>
                            <dl className="mt-3 space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <dt className="text-muted">Items</dt>
                                    <dd>{money(order.itemsTotal)}</dd>
                                </div>
                                {order.discountTotal > 0 && (
                                    <div className="flex justify-between text-primary">
                                        <dt>Discount</dt>
                                        <dd>− {money(order.discountTotal)}</dd>
                                    </div>
                                )}
                                <div className="flex justify-between">
                                    <dt className="text-muted">Shipping</dt>
                                    <dd>{order.shippingFee === 0 ? "Free" : money(order.shippingFee)}</dd>
                                </div>
                                {order.codFee > 0 && (
                                    <div className="flex justify-between">
                                        <dt className="text-muted">COD fee</dt>
                                        <dd>{money(order.codFee)}</dd>
                                    </div>
                                )}
                                <div className="flex justify-between border-t border-line pt-2 text-base font-bold">
                                    <dt>Total</dt>
                                    <dd>{money(order.totalAmount)}</dd>
                                </div>
                            </dl>
                            <p className="mt-3 text-xs text-muted">
                                {order.paymentMethod === "COD" ? "Cash on Delivery" : "Paid online (Razorpay)"} ·{" "}
                                {order.paymentStatus}
                            </p>
                        </div>

                        <div className="card p-4">
                            <h2 className="text-sm font-bold uppercase tracking-wider">Delivery address</h2>
                            <address className="mt-3 text-sm not-italic">
                                <span className="block font-semibold">{order.shippingAddress.fullName}</span>
                                <span className="mt-0.5 block text-muted">
                                    {order.shippingAddress.addressLine1}
                                    {order.shippingAddress.addressLine2 ? `, ${order.shippingAddress.addressLine2}` : ""}
                                    , {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
                                    {order.shippingAddress.pincode}
                                </span>
                                <span className="mt-0.5 block text-muted">{order.shippingAddress.phone}</span>
                            </address>
                        </div>

                        <button type="button" onClick={openInvoice} className="btn-outline w-full">
                            <FileText size={16} /> Print invoice
                        </button>

                        {canCancel && (
                            <button
                                type="button"
                                onClick={requestCancellation}
                                className="btn-ghost w-full text-xs"
                                disabled={cancelling}
                            >
                                {cancelling ? <Loader2 size={14} className="animate-spin" /> : "Request cancellation"}
                            </button>
                        )}
                    </aside>
                </div>
            </div>
        </>
    );
};

/** Minimal, printable invoice built from the server's invoice payload. */
const buildInvoiceHtml = (invoice) => {
    const rows = invoice.items
        .map(
            (i) => `<tr>
                <td>${escapeHtml(i.name)}<br><small>${escapeHtml(i.color)} · ${escapeHtml(i.size)}</small></td>
                <td style="text-align:center">${i.quantity}</td>
                <td style="text-align:right">₹${i.price}</td>
                <td style="text-align:right">₹${i.lineTotal}</td>
            </tr>`
        )
        .join("");

    return `<!DOCTYPE html><html><head><meta charset="utf-8">
<title>Invoice ${escapeHtml(invoice.invoiceNumber)}</title>
<style>
  body{font-family:Inter,Arial,sans-serif;color:#000;margin:32px;}
  h1{font-size:20px;margin:0 0 4px}
  .muted{color:#666;font-size:12px}
  table{width:100%;border-collapse:collapse;margin-top:18px;font-size:13px}
  th,td{border-bottom:1px solid #E5E5E5;padding:8px 4px;text-align:left;vertical-align:top}
  tfoot td{border:0;padding:4px}
  .total{font-weight:700;border-top:2px solid #000}
  .brand{color:#DC143C;font-weight:700;letter-spacing:.08em}
</style></head><body>
<p class="brand">STREET STYLE INDIA</p>
<h1>Invoice ${escapeHtml(invoice.invoiceNumber)}</h1>
<p class="muted">${new Date(invoice.issuedAt || Date.now()).toLocaleString("en-IN")} · ${escapeHtml(
        invoice.paymentMethod || ""
    )} · ${escapeHtml(invoice.paymentStatus || "")}</p>
<p class="muted">${escapeHtml(invoice.buyer?.fullName || "")}<br>
${escapeHtml(invoice.buyer?.addressLine1 || "")}, ${escapeHtml(invoice.buyer?.city || "")},
${escapeHtml(invoice.buyer?.state || "")} ${escapeHtml(invoice.buyer?.pincode || "")}<br>
${escapeHtml(invoice.buyer?.phone || "")}</p>
<table><thead><tr><th>Item</th><th style="text-align:center">Qty</th><th style="text-align:right">Price</th><th style="text-align:right">Total</th></tr></thead>
<tbody>${rows}</tbody>
<tfoot>
  <tr><td colspan="3" style="text-align:right">Items</td><td style="text-align:right">₹${invoice.itemsTotal}</td></tr>
  <tr><td colspan="3" style="text-align:right">Shipping</td><td style="text-align:right">₹${invoice.shippingFee}</td></tr>
  <tr class="total"><td colspan="3" style="text-align:right">Total</td><td style="text-align:right">₹${invoice.totalAmount}</td></tr>
</tfoot></table>
</body></html>`;
};

const escapeHtml = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export default OrderDetails;
