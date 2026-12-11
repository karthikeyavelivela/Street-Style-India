import { useCallback, useEffect, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import api, { errorMessage, fieldErrors } from "../../lib/api";
import { EmptyRow, Panel, PanelHeader, StatCard, TableWrap, Td, Th } from "../../components/admin/Bits";
import { RowSkeleton } from "../../components/ui/Skeleton";
import { dateLong, money } from "../../lib/format";
import { useToast } from "../../context/ToastContext";
import cn from "../../lib/cn";

const BLANK = {
    name: "",
    email: "",
    phone: "",
    department: "",
    role: "",
    salary: "",
    status: "active",
    joinDate: new Date().toISOString().slice(0, 10),
};

const Employees = () => {
    const toast = useToast();

    const [rows, setRows] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [keyword, setKeyword] = useState("");
    const [status, setStatus] = useState("");
    const [loading, setLoading] = useState(true);

    const [form, setForm] = useState(BLANK);
    const [open, setOpen] = useState(false);
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const { data } = await api.get("/admin-main/employees", {
                params: { keyword: keyword || undefined, status: status || undefined },
            });
            setRows(data);
        } catch (error) {
            toast.error(errorMessage(error, "Could not load the employees"));
        } finally {
            setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [keyword, status]);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        api.get("/admin-main/departments")
            .then(({ data }) => {
                setDepartments(data);
                setForm((f) => ({ ...f, department: f.department || data[0]?._id || "" }));
            })
            .catch(() => setDepartments([]));
    }, []);

    const save = async (event) => {
        event.preventDefault();
        setSaving(true);
        setErrors({});
        try {
            await api.post("/admin-main/employees", {
                name: form.name.trim(),
                email: form.email || undefined,
                phone: form.phone || undefined,
                department: form.department,
                role: form.role.trim(),
                salary: Number(form.salary),
                status: form.status,
                joinDate: form.joinDate || undefined,
            });
            setForm({ ...BLANK, department: departments[0]?._id || "" });
            setOpen(false);
            toast.success("Employee added");
            await load();
        } catch (error) {
            setErrors(fieldErrors(error));
            toast.error(errorMessage(error, "Could not add that employee"));
        } finally {
            setSaving(false);
        }
    };

    const setEmployeeStatus = async (employee, next) => {
        try {
            const { data } = await api.put(`/admin-main/employees/${employee._id}`, { status: next });
            setRows((r) => r.map((e) => (e._id === data._id ? data : e)));
            toast.success(`Marked ${next}`);
        } catch (error) {
            toast.error(errorMessage(error, "Could not update that employee"));
        }
    };

    const remove = async (employee) => {
        if (!window.confirm(`Remove ${employee.name}?`)) return;
        try {
            await api.delete(`/admin-main/employees/${employee._id}`);
            toast.success("Employee removed");
            await load();
        } catch (error) {
            toast.error(errorMessage(error, "Could not remove that employee"));
        }
    };

    const active = rows.filter((e) => e.status === "active");
    const payroll = active.reduce((sum, e) => sum + (e.salary || 0), 0);

    return (
        <>
            <PanelHeader title="EMPLOYEES" subtitle="Who works here and what they cost">
                <button type="button" onClick={() => setOpen((v) => !v)} className="btn-primary text-xs">
                    <Plus size={15} /> Add an employee
                </button>
            </PanelHeader>

            <div className="grid grid-cols-3 gap-2.5">
                <StatCard label="On the team" value={rows.length} />
                <StatCard label="Active" value={active.length} />
                <StatCard label="Monthly payroll" value={money(payroll)} tone="primary" />
            </div>

            {open && (
                <Panel className="mt-3" title="New employee">
                    <form onSubmit={save} className="grid gap-2 sm:grid-cols-2">
                        <div>
                            <label className="label" htmlFor="emp-name">
                                Name
                            </label>
                            <input
                                id="emp-name"
                                className="field"
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                required
                            />
                            {errors.name && <p className="mt-1 text-xs text-primary">{errors.name}</p>}
                        </div>
                        <div>
                            <label className="label" htmlFor="emp-role">
                                Job title
                            </label>
                            <input
                                id="emp-role"
                                className="field"
                                value={form.role}
                                onChange={(e) => setForm({ ...form, role: e.target.value })}
                                required
                            />
                            {errors.role && <p className="mt-1 text-xs text-primary">{errors.role}</p>}
                        </div>
                        <div>
                            <label className="label" htmlFor="emp-dept">
                                Department
                            </label>
                            <select
                                id="emp-dept"
                                className="field"
                                value={form.department}
                                onChange={(e) => setForm({ ...form, department: e.target.value })}
                                required
                            >
                                {departments.map((d) => (
                                    <option key={d._id} value={d._id}>
                                        {d.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="label" htmlFor="emp-salary">
                                Monthly salary (₹)
                            </label>
                            <input
                                id="emp-salary"
                                className="field"
                                type="number"
                                min="0"
                                value={form.salary}
                                onChange={(e) => setForm({ ...form, salary: e.target.value })}
                                required
                            />
                        </div>
                        <div>
                            <label className="label" htmlFor="emp-phone">
                                Phone (optional)
                            </label>
                            <input
                                id="emp-phone"
                                className="field"
                                inputMode="numeric"
                                maxLength={10}
                                value={form.phone}
                                onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "") })}
                            />
                            {errors.phone && <p className="mt-1 text-xs text-primary">{errors.phone}</p>}
                        </div>
                        <div>
                            <label className="label" htmlFor="emp-email">
                                Email (optional)
                            </label>
                            <input
                                id="emp-email"
                                type="email"
                                className="field"
                                value={form.email}
                                onChange={(e) => setForm({ ...form, email: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="label" htmlFor="emp-join">
                                Joined on
                            </label>
                            <input
                                id="emp-join"
                                type="date"
                                className="field"
                                value={form.joinDate}
                                onChange={(e) => setForm({ ...form, joinDate: e.target.value })}
                            />
                        </div>
                        <div className="flex gap-2 sm:col-span-2">
                            <button type="button" onClick={() => setOpen(false)} className="btn-ghost text-xs">
                                Cancel
                            </button>
                            <button type="submit" className="btn-primary ml-auto text-xs" disabled={saving}>
                                {saving ? "Saving…" : "Add employee"}
                            </button>
                        </div>
                    </form>
                </Panel>
            )}

            <Panel className="mt-3">
                <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                        <input
                            className="field pl-9"
                            placeholder="Name, role, email or phone"
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                        />
                    </div>
                    <select className="field sm:w-44" value={status} onChange={(e) => setStatus(e.target.value)}>
                        <option value="">Everyone</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                        <option value="terminated">Left</option>
                    </select>
                </div>

                <div className="mt-3">
                    {loading ? (
                        <RowSkeleton rows={4} />
                    ) : (
                        <TableWrap>
                            <thead>
                                <tr>
                                    <Th>Employee</Th>
                                    <Th>Department</Th>
                                    <Th>Joined</Th>
                                    <Th>Salary</Th>
                                    <Th>State</Th>
                                    <Th className="text-right">Actions</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.length === 0 && <EmptyRow colSpan={6} message="Nobody matched." />}
                                {rows.map((employee) => (
                                    <tr key={employee._id}>
                                        <Td>
                                            <p className="font-semibold">{employee.name}</p>
                                            <p className="text-[11px] text-muted">{employee.role}</p>
                                            {employee.phone && <p className="text-[11px] text-muted">{employee.phone}</p>}
                                        </Td>
                                        <Td className="text-xs">{employee.department?.name || "—"}</Td>
                                        <Td className="text-xs text-muted">
                                            {employee.joinDate ? dateLong(employee.joinDate) : "—"}
                                        </Td>
                                        <Td className="tabular-nums">{money(employee.salary)}</Td>
                                        <Td>
                                            <span
                                                className={cn(
                                                    "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                                                    employee.status === "active"
                                                        ? "bg-primary text-white"
                                                        : "bg-surface-alt text-muted"
                                                )}
                                            >
                                                {employee.status}
                                            </span>
                                        </Td>
                                        <Td className="text-right">
                                            <div className="inline-flex gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setEmployeeStatus(
                                                            employee,
                                                            employee.status === "active" ? "inactive" : "active"
                                                        )
                                                    }
                                                    className="btn-outline text-xs"
                                                >
                                                    {employee.status === "active" ? "Mark inactive" : "Mark active"}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => remove(employee)}
                                                    className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-primary-50 hover:text-primary"
                                                    aria-label={`Remove ${employee.name}`}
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
            </Panel>
        </>
    );
};

export default Employees;
