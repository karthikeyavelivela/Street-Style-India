import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, History, Pencil, Plus, Search, Trash2 } from "lucide-react";
import api, { errorMessage, fieldErrors } from "../../lib/api";
import { EmptyRow, Pager, Panel, PanelHeader, TableWrap, Td, Th } from "../../components/admin/Bits";
import ProductForm from "../../components/admin/ProductForm";
import Img from "../../components/ui/Img";
import { RowSkeleton } from "../../components/ui/Skeleton";
import { dateTime, money } from "../../lib/format";
import { useToast } from "../../context/ToastContext";
import cn from "../../lib/cn";

const ACTIONS = [
    { id: "in", label: "Stock in", hint: "A delivery arrived" },
    { id: "out", label: "Stock out", hint: "Taken off the shelf" },
    { id: "adjust", label: "Correct count", hint: "Set the count to what you see" },
    { id: "damage", label: "Damaged", hint: "Write it off" },
    { id: "offline_sale", label: "Counter sale", hint: "Sold in the studio" },
];

const Products = () => {
    const toast = useToast();

    const [rows, setRows] = useState([]);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [keyword, setKeyword] = useState("");
    const [lowOnly, setLowOnly] = useState(false);
    const [loading, setLoading] = useState(true);

    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});
    const [stockFor, setStockFor] = useState(null);
    const [movementsFor, setMovementsFor] = useState(null);
    const [movements, setMovements] = useState([]);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const { data } = await api.get("/admin-main/products", {
                params: { page, limit: 20, keyword: keyword || undefined, lowStock: lowOnly ? true : undefined },
            });
            setRows(data.products);
            setPages(data.pages);
            setTotal(data.total);
        } catch (error) {
            toast.error(errorMessage(error, "Could not load the stock list"));
        } finally {
            setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, keyword, lowOnly]);

    useEffect(() => {
        load();
    }, [load]);

    const save = async (payload) => {
        setSaving(true);
        setErrors({});
        try {
            if (editing === "new") {
                await api.post("/admin-main/products", payload);
                toast.success("Product created");
            } else {
                await api.put(`/admin-main/products/${editing._id}`, payload);
                toast.success("Product saved");
            }
            setEditing(null);
            await load();
        } catch (error) {
            setErrors(fieldErrors(error));
            toast.error(errorMessage(error, "Could not save that product"));
        } finally {
            setSaving(false);
        }
    };

    const removeOne = async (product) => {
        if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
        try {
            await api.delete(`/admin-main/products/${product._id}`);
            toast.success("Product deleted");
            await load();
        } catch (error) {
            toast.error(errorMessage(error, "Could not delete that product"));
        }
    };

    const openMovements = async (product) => {
        setMovementsFor(product);
        setMovements([]);
        try {
            const { data } = await api.get(`/admin-main/products/${product._id}/movements`);
            setMovements(data);
        } catch (error) {
            toast.error(errorMessage(error, "Could not load the stock history"));
        }
    };

    if (editing) {
        return (
            <>
                <PanelHeader title={editing === "new" ? "NEW PRODUCT" : "EDIT PRODUCT"} subtitle={editing === "new" ? "" : editing.name}>
                    <button type="button" onClick={() => setEditing(null)} className="btn-outline text-xs">
                        <ArrowLeft size={14} /> Back
                    </button>
                </PanelHeader>
                <Panel>
                    <ProductForm
                        product={editing === "new" ? null : editing}
                        signatureUrl="/admin-main/uploads/signature"
                        onSubmit={save}
                        onCancel={() => setEditing(null)}
                        saving={saving}
                        errors={errors}
                    />
                </Panel>
            </>
        );
    }

    return (
        <>
            <PanelHeader title="STOCK" subtitle={`${total} products`}>
                <button type="button" onClick={() => setEditing("new")} className="btn-primary text-xs">
                    <Plus size={15} /> New product
                </button>
            </PanelHeader>

            <Panel>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                        <input
                            className="field pl-9"
                            placeholder="Name, category, SKU or colour"
                            value={keyword}
                            onChange={(e) => {
                                setPage(1);
                                setKeyword(e.target.value);
                            }}
                        />
                    </div>
                    <label className="flex items-center gap-2 text-sm font-semibold">
                        <input
                            type="checkbox"
                            className="h-4 w-4 accent-[var(--color-primary)]"
                            checked={lowOnly}
                            onChange={(e) => {
                                setPage(1);
                                setLowOnly(e.target.checked);
                            }}
                        />
                        Only low stock
                    </label>
                </div>

                <div className="mt-3">
                    {loading ? (
                        <RowSkeleton rows={5} />
                    ) : (
                        <TableWrap>
                            <thead>
                                <tr>
                                    <Th>Product</Th>
                                    <Th>On hand</Th>
                                    <Th>Online</Th>
                                    <Th>Counter</Th>
                                    <Th>Value</Th>
                                    <Th className="text-right">Actions</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.length === 0 && <EmptyRow colSpan={6} message="No products matched." />}
                                {rows.map((product) => (
                                    <tr key={product._id}>
                                        <Td>
                                            <div className="flex items-center gap-2.5">
                                                <Img
                                                    src={product.images?.[0] || product.variants?.[0]?.images?.[0]}
                                                    alt={product.name}
                                                    width={80}
                                                    height={100}
                                                    sizes="40px"
                                                    wrapperClassName="h-12 w-10 shrink-0 rounded"
                                                />
                                                <div className="min-w-0">
                                                    <p className="line-clamp-1 font-semibold">{product.name}</p>
                                                    <p className="text-[11px] text-muted">
                                                        {product.category} · {money(product.price)}
                                                    </p>
                                                </div>
                                            </div>
                                        </Td>
                                        <Td
                                            className={cn(
                                                "tabular-nums",
                                                product.availableStock <= (product.lowStockThreshold ?? 5) &&
                                                    "font-semibold text-primary"
                                            )}
                                        >
                                            {product.availableStock ?? 0}
                                        </Td>
                                        <Td className="tabular-nums text-muted">{product.onlineSales ?? 0}</Td>
                                        <Td className="tabular-nums text-muted">{product.offlineSales ?? 0}</Td>
                                        <Td className="tabular-nums">
                                            {money((product.availableStock || 0) * (product.price || 0))}
                                        </Td>
                                        <Td className="text-right">
                                            <div className="inline-flex flex-wrap justify-end gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => setStockFor(product)}
                                                    className="btn-primary text-xs"
                                                >
                                                    Stock
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => openMovements(product)}
                                                    className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-surface-alt hover:text-ink"
                                                    aria-label={`Stock history for ${product.name}`}
                                                >
                                                    <History size={15} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setEditing(product)}
                                                    className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-surface-alt hover:text-ink"
                                                    aria-label={`Edit ${product.name}`}
                                                >
                                                    <Pencil size={15} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => removeOne(product)}
                                                    className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-primary-50 hover:text-primary"
                                                    aria-label={`Delete ${product.name}`}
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

            {stockFor && (
                <StockDialog
                    product={stockFor}
                    onClose={() => setStockFor(null)}
                    onDone={async () => {
                        setStockFor(null);
                        await load();
                    }}
                />
            )}

            {movementsFor && (
                <Modal title={`Stock history — ${movementsFor.name}`} onClose={() => setMovementsFor(null)}>
                    {movements.length === 0 ? (
                        <p className="py-8 text-center text-sm text-muted">No movements recorded yet.</p>
                    ) : (
                        <ul className="divide-y divide-line">
                            {movements.map((m) => (
                                <li key={m._id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                                    <div>
                                        <p className="font-semibold capitalize">{String(m.type).replace("_", " ")}</p>
                                        <p className="text-[11px] text-muted">
                                            {dateTime(m.createdAt)}
                                            {m.size || m.color ? ` · ${[m.color, m.size].filter(Boolean).join(" / ")}` : ""}
                                            {m.reason ? ` · ${m.reason}` : ""}
                                        </p>
                                        {m.actorName && <p className="text-[11px] text-muted">by {m.actorName}</p>}
                                    </div>
                                    <span
                                        className={cn(
                                            "shrink-0 tabular-nums font-bold",
                                            Number(m.quantity) >= 0 ? "text-ink" : "text-primary"
                                        )}
                                    >
                                        {Number(m.quantity) > 0 ? "+" : ""}
                                        {m.quantity}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </Modal>
            )}
        </>
    );
};

/* ------------------------------ stock movement ------------------------------- */

const StockDialog = ({ product, onClose, onDone }) => {
    const toast = useToast();
    const variants = product.variants?.length ? product.variants : [];

    const [action, setAction] = useState("in");
    const [color, setColor] = useState(variants[0]?.color || "");
    const [size, setSize] = useState(variants[0]?.sizes?.[0]?.size || "");
    const [quantity, setQuantity] = useState(1);
    const [price, setPrice] = useState(product.price || "");
    const [reason, setReason] = useState("");
    const [customerName, setCustomerName] = useState("");
    const [customerPhone, setCustomerPhone] = useState("");
    const [paymentMode, setPaymentMode] = useState("Cash");
    const [busy, setBusy] = useState(false);

    const sizesForColor = variants.find((v) => v.color === color)?.sizes || [];
    const isSale = action === "offline_sale";

    const submit = async (event) => {
        event.preventDefault();
        setBusy(true);
        try {
            const body = {
                action,
                quantity: Number(quantity),
                ...(color ? { color } : {}),
                ...(size ? { size } : {}),
                ...(reason ? { reason } : {}),
                ...(isSale
                    ? {
                          price: Number(price) || undefined,
                          customerName: customerName || undefined,
                          customerPhone: customerPhone || undefined,
                          paymentMode,
                      }
                    : {}),
            };
            await api.put(`/admin-main/products/${product._id}/stock`, body);
            toast.success("Stock updated — the store shows the new count right away");
            onDone();
        } catch (error) {
            toast.error(errorMessage(error, "Could not update the stock"));
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal title={product.name} onClose={onClose}>
            <form onSubmit={submit} className="space-y-3">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {ACTIONS.map((a) => (
                        <button
                            key={a.id}
                            type="button"
                            onClick={() => setAction(a.id)}
                            className={cn(
                                "rounded-xl border p-2.5 text-left",
                                action === a.id ? "border-ink bg-surface-alt" : "border-line"
                            )}
                            aria-pressed={action === a.id}
                        >
                            <span className="block text-xs font-bold uppercase tracking-wider">{a.label}</span>
                            <span className="mt-0.5 block text-[11px] text-muted">{a.hint}</span>
                        </button>
                    ))}
                </div>

                <div className="grid gap-2 sm:grid-cols-3">
                    <div>
                        <label className="label" htmlFor="st-color">
                            Colour
                        </label>
                        <select
                            id="st-color"
                            className="field"
                            value={color}
                            onChange={(e) => {
                                setColor(e.target.value);
                                const first = variants.find((v) => v.color === e.target.value)?.sizes?.[0]?.size;
                                setSize(first || "");
                            }}
                        >
                            {variants.map((v) => (
                                <option key={v.color} value={v.color}>
                                    {v.color}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="label" htmlFor="st-size">
                            Size
                        </label>
                        <select id="st-size" className="field" value={size} onChange={(e) => setSize(e.target.value)}>
                            {sizesForColor.map((row) => (
                                <option key={row.size} value={row.size}>
                                    {row.size} ({row.stock} left)
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="label" htmlFor="st-qty">
                            {action === "adjust" ? "New count" : "Quantity"}
                        </label>
                        <input
                            id="st-qty"
                            className="field"
                            type="number"
                            min="0"
                            value={quantity}
                            onChange={(e) => setQuantity(e.target.value)}
                            required
                        />
                    </div>
                </div>

                {isSale && (
                    <div className="grid gap-2 sm:grid-cols-2">
                        <div>
                            <label className="label" htmlFor="st-price">
                                Price each (₹)
                            </label>
                            <input
                                id="st-price"
                                className="field"
                                type="number"
                                min="0"
                                value={price}
                                onChange={(e) => setPrice(e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="label" htmlFor="st-mode">
                                Paid by
                            </label>
                            <select
                                id="st-mode"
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
                            <label className="label" htmlFor="st-cname">
                                Customer name (optional)
                            </label>
                            <input
                                id="st-cname"
                                className="field"
                                value={customerName}
                                onChange={(e) => setCustomerName(e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="label" htmlFor="st-cphone">
                                Customer phone (optional)
                            </label>
                            <input
                                id="st-cphone"
                                className="field"
                                inputMode="numeric"
                                maxLength={10}
                                value={customerPhone}
                                onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, ""))}
                            />
                        </div>
                    </div>
                )}

                <div>
                    <label className="label" htmlFor="st-reason">
                        Note (optional)
                    </label>
                    <input id="st-reason" className="field" value={reason} onChange={(e) => setReason(e.target.value)} />
                </div>

                <div className="flex gap-2 border-t border-line pt-3">
                    <button type="button" onClick={onClose} className="btn-ghost text-xs">
                        Cancel
                    </button>
                    <button type="submit" className="btn-primary ml-auto text-xs" disabled={busy}>
                        {busy ? "Saving…" : "Apply"}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

/** Small centred dialog used by this screen only. */
const Modal = ({ title, children, onClose }) => (
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true">
        <button type="button" className="absolute inset-0 bg-black/45" onClick={onClose} aria-label="Close" />
        <div className="relative max-h-[88dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-4 sm:max-w-xl sm:rounded-2xl">
            <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-sm font-bold uppercase tracking-wider">{title}</h2>
                <button type="button" onClick={onClose} className="text-xs font-bold text-muted hover:text-ink">
                    Close
                </button>
            </div>
            {children}
        </div>
    </div>
);

export default Products;
