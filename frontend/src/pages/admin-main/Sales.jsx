import { useCallback, useEffect, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import api, { errorMessage, fieldErrors } from "../../lib/api";
import { EmptyRow, Pager, Panel, PanelHeader, StatCard, TableWrap, Td, Th } from "../../components/admin/Bits";
import { RowSkeleton } from "../../components/ui/Skeleton";
import { dateTime, money } from "../../lib/format";
import { useToast } from "../../context/ToastContext";

const Sales = () => {
    const toast = useToast();

    const [rows, setRows] = useState([]);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [revenue, setRevenue] = useState(0);
    const [units, setUnits] = useState(0);
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [loading, setLoading] = useState(true);
    const [adding, setAdding] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const { data } = await api.get("/admin-main/sales", {
                params: { page, limit: 20, from: from || undefined, to: to || undefined },
            });
            setRows(data.sales);
            setPages(data.pages);
            setTotal(data.total);
            setRevenue(data.revenue);
            setUnits(data.units);
        } catch (error) {
            toast.error(errorMessage(error, "Could not load the sales"));
        } finally {
            setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, from, to]);

    useEffect(() => {
        load();
    }, [load]);

    const remove = async (sale) => {
        if (!window.confirm("Remove this sale? The stock goes back on the shelf.")) return;
        try {
            await api.delete(`/admin-main/sales/${sale._id}`);
            toast.success("Sale removed and stock returned");
            await load();
        } catch (error) {
            toast.error(errorMessage(error, "Could not remove that sale"));
        }
    };

    return (
        <>
            <PanelHeader title="OFFLINE SALES" subtitle="Everything sold at the counter">
                <button type="button" onClick={() => setAdding(true)} className="btn-primary text-xs">
                    <Plus size={15} /> Record a sale
                </button>
            </PanelHeader>

            <div className="grid grid-cols-3 gap-2.5">
                <StatCard label="Sales" value={total} />
                <StatCard label="Pieces" value={units} />
                <StatCard label="Revenue" value={money(revenue)} tone="primary" />
            </div>

            <Panel className="mt-3">
                <div className="grid gap-2 sm:grid-cols-2">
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
                                    <Th>When</Th>
                                    <Th>Product</Th>
                                    <Th>Qty</Th>
                                    <Th>Each</Th>
                                    <Th>Total</Th>
                                    <Th>Paid by</Th>
                                    <Th className="text-right">Remove</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.length === 0 && <EmptyRow colSpan={7} message="No sales in this range." />}
                                {rows.map((sale) => (
                                    <tr key={sale._id}>
                                        <Td className="text-xs text-muted">{dateTime(sale.date)}</Td>
                                        <Td>
                                            <p className="font-semibold">{sale.productName}</p>
                                            <p className="text-[11px] text-muted">
                                                {[sale.color, sale.size].filter(Boolean).join(" / ")}
                                                {sale.customerName ? ` · ${sale.customerName}` : ""}
                                            </p>
                                        </Td>
                                        <Td className="tabular-nums">{sale.quantity}</Td>
                                        <Td className="tabular-nums">{money(sale.price)}</Td>
                                        <Td className="tabular-nums font-semibold">{money(sale.total)}</Td>
                                        <Td className="text-xs">{sale.paymentMode}</Td>
                                        <Td className="text-right">
                                            <button
                                                type="button"
                                                onClick={() => remove(sale)}
                                                className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-primary-50 hover:text-primary"
                                                aria-label="Remove this sale"
                                            >
                                                <Trash2 size={15} />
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

            {adding && (
                <NewSale
                    onClose={() => setAdding(false)}
                    onDone={async () => {
                        setAdding(false);
                        await load();
                    }}
                />
            )}
        </>
    );
};

/** Pick a product by search, then a colour, a size and a quantity. */
const NewSale = ({ onClose, onDone }) => {
    const toast = useToast();

    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);
    const [product, setProduct] = useState(null);
    const [color, setColor] = useState("");
    const [size, setSize] = useState("");
    const [quantity, setQuantity] = useState(1);
    const [price, setPrice] = useState("");
    const [customerName, setCustomerName] = useState("");
    const [customerPhone, setCustomerPhone] = useState("");
    const [paymentMode, setPaymentMode] = useState("Cash");
    const [notes, setNotes] = useState("");
    const [errors, setErrors] = useState({});
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (query.trim().length < 2) {
            setResults([]);
            return undefined;
        }
        const timer = setTimeout(() => {
            api.get("/admin-main/search", { params: { q: query.trim() } })
                .then(({ data }) => setResults(data.products || []))
                .catch(() => setResults([]));
        }, 250);
        return () => clearTimeout(timer);
    }, [query]);

    const pick = (p) => {
        setProduct(p);
        const firstColor = p.variants?.[0]?.color || "";
        setColor(firstColor);
        setSize(p.variants?.[0]?.sizes?.[0]?.size || "");
        setPrice(p.finalPrice ?? p.price ?? "");
        setResults([]);
        setQuery("");
    };

    const sizes = product?.variants?.find((v) => v.color === color)?.sizes || [];

    const submit = async (event) => {
        event.preventDefault();
        if (!product) return;
        setBusy(true);
        setErrors({});
        try {
            await api.post("/admin-main/sales", {
                productId: product._id,
                quantity: Number(quantity),
                size,
                color,
                price: Number(price) || undefined,
                customerName: customerName || undefined,
                customerPhone: customerPhone || undefined,
                paymentMode,
                notes: notes || undefined,
            });
            toast.success("Sale recorded and stock reduced");
            onDone();
        } catch (error) {
            setErrors(fieldErrors(error));
            toast.error(errorMessage(error, "Could not record that sale"));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true">
            <button type="button" className="absolute inset-0 bg-black/45" onClick={onClose} aria-label="Close" />
            <form
                onSubmit={submit}
                className="relative max-h-[88dvh] w-full overflow-y-auto rounded-t-2xl bg-surface p-4 sm:max-w-xl sm:rounded-2xl"
            >
                <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-sm font-bold uppercase tracking-wider">Record a counter sale</h2>
                    <button type="button" onClick={onClose} className="text-xs font-bold text-muted hover:text-ink">
                        Close
                    </button>
                </div>

                {!product ? (
                    <>
                        <div className="relative">
                            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                            <input
                                className="field pl-9"
                                placeholder="Search a product by name, SKU or colour"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                autoFocus
                            />
                        </div>
                        <ul className="mt-2 divide-y divide-line">
                            {results.map((p) => (
                                <li key={p._id}>
                                    <button type="button" onClick={() => pick(p)} className="w-full py-2.5 text-left">
                                        <p className="text-sm font-semibold">{p.name}</p>
                                        <p className="text-[11px] text-muted">
                                            {p.category} · {money(p.finalPrice ?? p.price)} · {p.availableStock} left
                                        </p>
                                    </button>
                                </li>
                            ))}
                            {query.trim().length >= 2 && results.length === 0 && (
                                <li className="py-6 text-center text-xs text-muted">Nothing matched.</li>
                            )}
                        </ul>
                    </>
                ) : (
                    <>
                        <div className="rounded-xl bg-surface-alt p-3">
                            <p className="text-sm font-bold">{product.name}</p>
                            <button
                                type="button"
                                onClick={() => setProduct(null)}
                                className="mt-0.5 text-[11px] font-bold text-primary"
                            >
                                Pick another product
                            </button>
                        </div>

                        <div className="mt-3 grid gap-2 sm:grid-cols-3">
                            <div>
                                <label className="label" htmlFor="sale-color">
                                    Colour
                                </label>
                                <select
                                    id="sale-color"
                                    className="field"
                                    value={color}
                                    onChange={(e) => {
                                        setColor(e.target.value);
                                        const first = product.variants?.find((v) => v.color === e.target.value)?.sizes?.[0];
                                        setSize(first?.size || "");
                                    }}
                                >
                                    {(product.variants || []).map((v) => (
                                        <option key={v.color} value={v.color}>
                                            {v.color}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="label" htmlFor="sale-size">
                                    Size
                                </label>
                                <select id="sale-size" className="field" value={size} onChange={(e) => setSize(e.target.value)}>
                                    {sizes.map((row) => (
                                        <option key={row.size} value={row.size}>
                                            {row.size} ({row.stock} left)
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="label" htmlFor="sale-qty">
                                    Quantity
                                </label>
                                <input
                                    id="sale-qty"
                                    className="field"
                                    type="number"
                                    min="1"
                                    value={quantity}
                                    onChange={(e) => setQuantity(e.target.value)}
                                    required
                                />
                            </div>
                            <div>
                                <label className="label" htmlFor="sale-price">
                                    Price each (₹)
                                </label>
                                <input
                                    id="sale-price"
                                    className="field"
                                    type="number"
                                    min="0"
                                    value={price}
                                    onChange={(e) => setPrice(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="label" htmlFor="sale-mode">
                                    Paid by
                                </label>
                                <select
                                    id="sale-mode"
                                    className="field"
                                    value={paymentMode}
                                    onChange={(e) => setPaymentMode(e.target.value)}
                                >
                                    {["Cash", "UPI", "Card", "Other"].map((m) => (
                                        <option key={m} value={m}>
                                            {m}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="label" htmlFor="sale-cname">
                                    Customer (optional)
                                </label>
                                <input
                                    id="sale-cname"
                                    className="field"
                                    value={customerName}
                                    onChange={(e) => setCustomerName(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="label" htmlFor="sale-cphone">
                                    Phone (optional)
                                </label>
                                <input
                                    id="sale-cphone"
                                    className="field"
                                    inputMode="numeric"
                                    maxLength={10}
                                    value={customerPhone}
                                    onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, ""))}
                                />
                                {errors.customerPhone && (
                                    <p className="mt-1 text-xs text-primary">{errors.customerPhone}</p>
                                )}
                            </div>
                            <div className="sm:col-span-2">
                                <label className="label" htmlFor="sale-notes">
                                    Note (optional)
                                </label>
                                <input id="sale-notes" className="field" value={notes} onChange={(e) => setNotes(e.target.value)} />
                            </div>
                        </div>

                        <p className="mt-3 rounded-xl bg-surface-alt px-3 py-2 text-sm font-bold">
                            Total {money((Number(price) || 0) * (Number(quantity) || 0))}
                        </p>

                        <div className="mt-3 flex gap-2 border-t border-line pt-3">
                            <button type="button" onClick={onClose} className="btn-ghost text-xs">
                                Cancel
                            </button>
                            <button type="submit" className="btn-primary ml-auto text-xs" disabled={busy}>
                                {busy ? "Saving…" : "Record sale"}
                            </button>
                        </div>
                    </>
                )}
            </form>
        </div>
    );
};

export default Sales;
