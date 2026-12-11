import { useCallback, useEffect, useState } from "react";
import { Search, ShieldCheck, ShieldOff, UserX, UserCheck } from "lucide-react";
import api, { errorMessage } from "../../lib/api";
import { EmptyRow, Pager, Panel, PanelHeader, TableWrap, Td, Th } from "../../components/admin/Bits";
import { RowSkeleton } from "../../components/ui/Skeleton";
import { dateLong, money } from "../../lib/format";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";

const Users = () => {
    const toast = useToast();
    const { user: me } = useAuth();

    const [rows, setRows] = useState([]);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [keyword, setKeyword] = useState("");
    const [role, setRole] = useState("");
    const [loading, setLoading] = useState(true);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const { data } = await api.get("/admin/users", {
                params: { page, limit: 20, keyword: keyword || undefined, role: role || undefined },
            });
            setRows(data.users);
            setPages(data.pages);
            setTotal(data.total);
        } catch (error) {
            toast.error(errorMessage(error, "Could not load the customers"));
        } finally {
            setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, keyword, role]);

    useEffect(() => {
        load();
    }, [load]);

    const update = async (user, patch, successMessage) => {
        try {
            const { data } = await api.put(`/admin/users/${user._id}`, patch);
            setRows((r) => r.map((u) => (u._id === user._id ? { ...u, ...data } : u)));
            toast.success(successMessage);
        } catch (error) {
            toast.error(errorMessage(error, "Could not update that customer"));
        }
    };

    return (
        <>
            <PanelHeader title="CUSTOMERS" subtitle={`${total} accounts`} />

            <Panel>
                <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                        <input
                            className="field pl-9"
                            placeholder="Name, email or phone"
                            value={keyword}
                            onChange={(e) => {
                                setPage(1);
                                setKeyword(e.target.value);
                            }}
                        />
                    </div>
                    <select
                        className="field sm:w-40"
                        value={role}
                        onChange={(e) => {
                            setPage(1);
                            setRole(e.target.value);
                        }}
                    >
                        <option value="">Everyone</option>
                        <option value="user">Customers</option>
                        <option value="admin">Admins</option>
                    </select>
                </div>

                <div className="mt-3">
                    {loading ? (
                        <RowSkeleton rows={5} />
                    ) : (
                        <TableWrap>
                            <thead>
                                <tr>
                                    <Th>Customer</Th>
                                    <Th>Joined</Th>
                                    <Th>Orders</Th>
                                    <Th>Spent</Th>
                                    <Th>Role</Th>
                                    <Th className="text-right">Actions</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.length === 0 && <EmptyRow colSpan={6} message="No customers matched." />}
                                {rows.map((user) => (
                                    <tr key={user._id}>
                                        <Td>
                                            <p className="font-semibold">{user.name}</p>
                                            <p className="text-[11px] text-muted">{user.email}</p>
                                            {user.phone && <p className="text-[11px] text-muted">{user.phone}</p>}
                                        </Td>
                                        <Td className="text-xs text-muted">{dateLong(user.createdAt)}</Td>
                                        <Td className="tabular-nums">{user.orderCount}</Td>
                                        <Td className="tabular-nums">{money(user.totalSpent)}</Td>
                                        <Td>
                                            <span className="text-xs font-semibold">
                                                {user.role === "admin" ? "Admin" : "Customer"}
                                            </span>
                                            {user.isBlocked && (
                                                <span className="mt-0.5 block text-[10px] font-bold uppercase text-primary">
                                                    Blocked
                                                </span>
                                            )}
                                        </Td>
                                        <Td className="text-right">
                                            <div className="inline-flex flex-wrap justify-end gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        update(
                                                            user,
                                                            { isBlocked: !user.isBlocked },
                                                            user.isBlocked ? "Account unblocked" : "Account blocked"
                                                        )
                                                    }
                                                    className="btn-outline text-xs"
                                                    disabled={user._id === me?._id}
                                                >
                                                    {user.isBlocked ? <UserCheck size={13} /> : <UserX size={13} />}
                                                    {user.isBlocked ? "Unblock" : "Block"}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        update(
                                                            user,
                                                            { role: user.role === "admin" ? "user" : "admin" },
                                                            user.role === "admin" ? "Admin access removed" : "Made an admin"
                                                        )
                                                    }
                                                    className="btn-outline text-xs"
                                                    disabled={user._id === me?._id}
                                                >
                                                    {user.role === "admin" ? <ShieldOff size={13} /> : <ShieldCheck size={13} />}
                                                    {user.role === "admin" ? "Remove admin" : "Make admin"}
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

export default Users;
