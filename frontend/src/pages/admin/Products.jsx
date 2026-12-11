import { useCallback, useEffect, useState } from "react";
import { Eye, EyeOff, Pencil, Plus, Search, Trash2 } from "lucide-react";
import api, { errorMessage, fieldErrors } from "../../lib/api";
import { EmptyRow, Pager, Panel, PanelHeader, TableWrap, Td, Th } from "../../components/admin/Bits";
import ProductForm from "../../components/admin/ProductForm";
import Img from "../../components/ui/Img";
import { RowSkeleton } from "../../components/ui/Skeleton";
import { money } from "../../lib/format";
import { useToast } from "../../context/ToastContext";
import cn from "../../lib/cn";

const Products = () => {
    const toast = useToast();

    const [rows, setRows] = useState([]);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [keyword, setKeyword] = useState("");
    const [category, setCategory] = useState("");
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);

    const [selected, setSelected] = useState([]);
    const [editing, setEditing] = useState(null); // product object, or "new"
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const { data } = await api.get("/products", {
                params: { page, limit: 20, includeInactive: true, keyword: keyword || undefined, category: category || undefined },
            });
            setRows(data.products);
            setPages(data.pages);
            setTotal(data.total);
        } catch (error) {
            toast.error(errorMessage(error, "Could not load the products"));
        } finally {
            setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, keyword, category]);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        api.get("/products/meta")
            .then(({ data }) => setCategories(data.categories || []))
            .catch(() => setCategories([]));
    }, []);

    const save = async (payload) => {
        setSaving(true);
        setErrors({});
        try {
            if (editing === "new") {
                await api.post("/products", payload);
                toast.success("Product created — it is live on the store now");
            } else {
                await api.put(`/products/${editing._id}`, payload);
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

    const togglePublished = async (product) => {
        try {
            await api.put(`/products/${product._id}`, { isActive: !product.isActive });
            setRows((r) => r.map((p) => (p._id === product._id ? { ...p, isActive: !p.isActive } : p)));
            toast.success(product.isActive ? "Hidden from the store" : "Published to the store");
        } catch (error) {
            toast.error(errorMessage(error, "Could not change that"));
        }
    };

    const removeOne = async (product) => {
        if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
        try {
            await api.delete(`/products/${product._id}`);
            toast.success("Product deleted");
            await load();
        } catch (error) {
            toast.error(errorMessage(error, "Could not delete that product"));
        }
    };

    const bulk = async (action, value) => {
        if (selected.length === 0) return;
        if (action === "delete" && !window.confirm(`Delete ${selected.length} products? This cannot be undone.`)) return;

        try {
            await api.post("/products/bulk", { ids: selected, action, ...(value === undefined ? {} : { value }) });
            toast.success(`${selected.length} product${selected.length === 1 ? "" : "s"} updated`);
            setSelected([]);
            await load();
        } catch (error) {
            toast.error(errorMessage(error, "That bulk action failed"));
        }
    };

    if (editing) {
        return (
            <>
                <PanelHeader title={editing === "new" ? "NEW PRODUCT" : "EDIT PRODUCT"} subtitle={editing === "new" ? "" : editing.name}>
                    <button type="button" onClick={() => setEditing(null)} className="btn-outline text-xs">
                        Back to list
                    </button>
                </PanelHeader>
                <Panel>
                    <ProductForm
                        product={editing === "new" ? null : editing}
                        categories={categories}
                        signatureUrl="/admin/uploads/signature"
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
            <PanelHeader title="PRODUCTS" subtitle={`${total} in the catalogue`}>
                <button type="button" onClick={() => setEditing("new")} className="btn-primary text-xs">
                    <Plus size={15} /> New product
                </button>
            </PanelHeader>

            <Panel>
                <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                        <input
                            className="field pl-9"
                            placeholder="Search by name"
                            value={keyword}
                            onChange={(e) => {
                                setPage(1);
                                setKeyword(e.target.value);
                            }}
                        />
                    </div>
                    <select
                        className="field sm:w-48"
                        value={category}
                        onChange={(e) => {
                            setPage(1);
                            setCategory(e.target.value);
                        }}
                    >
                        <option value="">All categories</option>
                        {categories.map((c) => (
                            <option key={c} value={c}>
                                {c}
                            </option>
                        ))}
                    </select>
                </div>

                {selected.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-surface-alt p-2.5">
                        <span className="text-xs font-bold">{selected.length} selected</span>
                        <button type="button" onClick={() => bulk("publish", true)} className="btn-outline text-xs">
                            Publish
                        </button>
                        <button type="button" onClick={() => bulk("publish", false)} className="btn-outline text-xs">
                            Hide
                        </button>
                        <button type="button" onClick={() => bulk("feature", true)} className="btn-outline text-xs">
                            Feature
                        </button>
                        <button type="button" onClick={() => bulk("trend", true)} className="btn-outline text-xs">
                            Mark trending
                        </button>
                        <button
                            type="button"
                            onClick={() => bulk("delete")}
                            className="btn-outline text-xs text-primary hover:bg-primary-50"
                        >
                            Delete
                        </button>
                        <button type="button" onClick={() => setSelected([])} className="btn-ghost text-xs sm:ml-auto">
                            Clear
                        </button>
                    </div>
                )}

                <div className="mt-3">
                    {loading ? (
                        <RowSkeleton rows={5} />
                    ) : (
                        <TableWrap>
                            <thead>
                                <tr>
                                    <Th className="w-8">
                                        <input
                                            type="checkbox"
                                            className="h-4 w-4 accent-[var(--color-primary)]"
                                            checked={rows.length > 0 && selected.length === rows.length}
                                            onChange={(e) => setSelected(e.target.checked ? rows.map((r) => r._id) : [])}
                                            aria-label="Select every product on this page"
                                        />
                                    </Th>
                                    <Th>Product</Th>
                                    <Th>Price</Th>
                                    <Th>Stock</Th>
                                    <Th>Live</Th>
                                    <Th className="text-right">Actions</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.length === 0 && <EmptyRow colSpan={6} message="No products matched." />}
                                {rows.map((product) => (
                                    <tr key={product._id}>
                                        <Td>
                                            <input
                                                type="checkbox"
                                                className="h-4 w-4 accent-[var(--color-primary)]"
                                                checked={selected.includes(product._id)}
                                                onChange={(e) =>
                                                    setSelected((s) =>
                                                        e.target.checked ? [...s, product._id] : s.filter((id) => id !== product._id)
                                                    )
                                                }
                                                aria-label={`Select ${product.name}`}
                                            />
                                        </Td>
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
                                                        {product.category}
                                                        {product.featured ? " · featured" : ""}
                                                        {product.trending ? " · trending" : ""}
                                                    </p>
                                                </div>
                                            </div>
                                        </Td>
                                        <Td className="tabular-nums">
                                            {money(product.finalPrice ?? product.price)}
                                            {product.discount > 0 && (
                                                <span className="block text-[11px] text-muted">−{product.discount}%</span>
                                            )}
                                        </Td>
                                        <Td
                                            className={cn(
                                                "tabular-nums",
                                                product.availableStock <= (product.lowStockThreshold ?? 5) && "text-primary font-semibold"
                                            )}
                                        >
                                            {product.availableStock ?? 0}
                                        </Td>
                                        <Td>
                                            <button
                                                type="button"
                                                onClick={() => togglePublished(product)}
                                                className={cn(
                                                    "inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold uppercase",
                                                    product.isActive ? "bg-primary text-white" : "bg-surface-alt text-muted"
                                                )}
                                                aria-pressed={product.isActive}
                                            >
                                                {product.isActive ? <Eye size={11} /> : <EyeOff size={11} />}
                                                {product.isActive ? "Live" : "Hidden"}
                                            </button>
                                        </Td>
                                        <Td className="text-right">
                                            <div className="inline-flex gap-1">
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
        </>
    );
};

export default Products;
