import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import api, { errorMessage, fieldErrors } from "../../lib/api";
import { EmptyRow, Pager, Panel, PanelHeader, StatCard, TableWrap, Td, Th } from "../../components/admin/Bits";
import { RowSkeleton } from "../../components/ui/Skeleton";
import { dateLong, money } from "../../lib/format";
import { useToast } from "../../context/ToastContext";

const CATEGORIES = ["Rent", "Electricity", "Salary", "Transport", "Marketing", "Packaging", "Misc", "Other"];

const today = () => new Date().toISOString().slice(0, 10);

const Expenses = () => {
    const toast = useToast();

    const [rows, setRows] = useState([]);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [amount, setAmount] = useState(0);
    const [category, setCategory] = useState("");
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [loading, setLoading] = useState(true);

    const [form, setForm] = useState({ title: "", amount: "", category: "Misc", description: "", date: today() });
    const [open, setOpen] = useState(false);
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const { data } = await api.get("/admin-main/expenses", {
                params: {
                    page,
                    limit: 20,
                    category: category || undefined,
                    from: from || undefined,
                    to: to || undefined,
                },
            });
            setRows(data.expenses);
            setPages(data.pages);
            setTotal(data.total);
            setAmount(data.amount);
        } catch (error) {
            toast.error(errorMessage(error, "Could not load the expenses"));
        } finally {
            setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, category, from, to]);

    useEffect(() => {
        load();
    }, [load]);

    const save = async (event) => {
        event.preventDefault();
        setSaving(true);
        setErrors({});
        try {
            await api.post("/admin-main/expenses", {
                title: form.title.trim(),
                amount: Number(form.amount),
                category: form.category,
                description: form.description || undefined,
                date: form.date || undefined,
            });
            setForm({ title: "", amount: "", category: "Misc", description: "", date: today() });
            setOpen(false);
            toast.success("Expense added");
            await load();
        } catch (error) {
            setErrors(fieldErrors(error));
            toast.error(errorMessage(error, "Could not add that expense"));
        } finally {
            setSaving(false);
        }
    };

    const remove = async (expense) => {
        if (!window.confirm(`Delete "${expense.title}"?`)) return;
        try {
            await api.delete(`/admin-main/expenses/${expense._id}`);
            toast.success("Expense deleted");
            await load();
        } catch (error) {
            toast.error(errorMessage(error, "Could not delete that expense"));
        }
    };

    return (
        <>
            <PanelHeader title="EXPENSES" subtitle="What the shop spends">
                <button type="button" onClick={() => setOpen((v) => !v)} className="btn-primary text-xs">
                    <Plus size={15} /> Add an expense
                </button>
            </PanelHeader>

            <div className="grid grid-cols-2 gap-2.5">
                <StatCard label="Entries" value={total} />
                <StatCard label="Total in this range" value={money(amount)} tone="primary" />
            </div>

            {open && (
                <Panel className="mt-3" title="New expense">
                    <form onSubmit={save} className="grid gap-2 sm:grid-cols-2">
                        <div>
                            <label className="label" htmlFor="e-title">
                                What was it for
                            </label>
                            <input
                                id="e-title"
                                className="field"
                                value={form.title}
                                onChange={(e) => setForm({ ...form, title: e.target.value })}
                                required
                            />
                            {errors.title && <p className="mt-1 text-xs text-primary">{errors.title}</p>}
                        </div>
                        <div>
                            <label className="label" htmlFor="e-amount">
                                Amount (₹)
                            </label>
                            <input
                                id="e-amount"
                                className="field"
                                type="number"
                                min="0"
                                value={form.amount}
                                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                                required
                            />
                            {errors.amount && <p className="mt-1 text-xs text-primary">{errors.amount}</p>}
                        </div>
                        <div>
                            <label className="label" htmlFor="e-category">
                                Category
                            </label>
                            <select
                                id="e-category"
                                className="field"
                                value={form.category}
                                onChange={(e) => setForm({ ...form, category: e.target.value })}
                            >
                                {CATEGORIES.map((c) => (
                                    <option key={c} value={c}>
                                        {c}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="label" htmlFor="e-date">
                                Date
                            </label>
                            <input
                                id="e-date"
                                type="date"
                                className="field"
                                value={form.date}
                                onChange={(e) => setForm({ ...form, date: e.target.value })}
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label className="label" htmlFor="e-desc">
                                Note (optional)
                            </label>
                            <input
                                id="e-desc"
                                className="field"
                                value={form.description}
                                onChange={(e) => setForm({ ...form, description: e.target.value })}
                            />
                        </div>
                        <div className="flex gap-2 sm:col-span-2">
                            <button type="button" onClick={() => setOpen(false)} className="btn-ghost text-xs">
                                Cancel
                            </button>
                            <button type="submit" className="btn-primary ml-auto text-xs" disabled={saving}>
                                {saving ? "Saving…" : "Add expense"}
                            </button>
                        </div>
                    </form>
                </Panel>
            )}

            <Panel className="mt-3">
                <div className="grid gap-2 sm:grid-cols-3">
                    <select
                        className="field"
                        value={category}
                        onChange={(e) => {
                            setPage(1);
                            setCategory(e.target.value);
                        }}
                    >
                        <option value="">Every category</option>
                        {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                                {c}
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
                                    <Th>Date</Th>
                                    <Th>What</Th>
                                    <Th>Category</Th>
                                    <Th>Amount</Th>
                                    <Th className="text-right">Delete</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.length === 0 && <EmptyRow colSpan={5} message="No expenses in this range." />}
                                {rows.map((expense) => (
                                    <tr key={expense._id}>
                                        <Td className="text-xs text-muted">{dateLong(expense.date)}</Td>
                                        <Td>
                                            <p className="font-semibold">{expense.title}</p>
                                            {expense.description && (
                                                <p className="text-[11px] text-muted">{expense.description}</p>
                                            )}
                                        </Td>
                                        <Td className="text-xs">{expense.category}</Td>
                                        <Td className="tabular-nums font-semibold">{money(expense.amount)}</Td>
                                        <Td className="text-right">
                                            <button
                                                type="button"
                                                onClick={() => remove(expense)}
                                                className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-primary-50 hover:text-primary"
                                                aria-label={`Delete ${expense.title}`}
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
        </>
    );
};

export default Expenses;
