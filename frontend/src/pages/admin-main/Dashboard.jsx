import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, Boxes, IndianRupee, Receipt, TrendingUp, Wallet } from "lucide-react";
import api, { errorMessage } from "../../lib/api";
import { EmptyRow, Panel, PanelHeader, StatCard, TableWrap, Td, Th } from "../../components/admin/Bits";
import { RowSkeleton } from "../../components/ui/Skeleton";
import { money } from "../../lib/format";
import { useToast } from "../../context/ToastContext";

const Dashboard = () => {
    const toast = useToast();
    const [stats, setStats] = useState(null);

    useEffect(() => {
        api.get("/admin-main/dashboard")
            .then(({ data }) => setStats(data))
            .catch((error) => toast.error(errorMessage(error, "Could not load the dashboard")));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!stats) return <RowSkeleton rows={4} />;

    return (
        <>
            <PanelHeader title="STOCK DASHBOARD" subtitle="Counter sales, stock and running costs" />

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                <StatCard label="Sold today" value={money(stats.todaySales)} hint={`${stats.todayUnits} pieces`} icon={IndianRupee} tone="primary" />
                <StatCard label="This week" value={money(stats.weekSales)} icon={Receipt} />
                <StatCard label="This month" value={money(stats.monthSales)} icon={Receipt} />
                <StatCard label="Profit this month" value={money(stats.profitThisMonth)} hint="counter sales minus expenses" icon={TrendingUp} />
                <StatCard label="Stock on hand" value={stats.availableStock} hint={`${stats.totalStock} total`} icon={Boxes} />
                <StatCard label="Stock value" value={money(stats.stockValue)} icon={IndianRupee} />
                <StatCard label="Expenses this month" value={money(stats.monthlyExpenses)} icon={Wallet} />
                <StatCard
                    label="Low stock"
                    value={stats.lowStockAlerts}
                    hint="need a refill"
                    icon={AlertTriangle}
                    tone={stats.lowStockAlerts ? "primary" : "default"}
                />
            </div>

            <div className="mt-4 grid gap-3 lg:grid-cols-3">
                <Panel title="Counter sales, last 7 days" className="lg:col-span-2">
                    <div className="h-60">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={stats.salesSeries}>
                                <defs>
                                    <linearGradient id="sales" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#DC143C" stopOpacity={0.35} />
                                        <stop offset="100%" stopColor="#DC143C" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" vertical={false} />
                                <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="#666666" />
                                <YAxis tick={{ fontSize: 11 }} stroke="#666666" width={55} />
                                <Tooltip formatter={(value, key) => (key === "revenue" ? money(value) : value)} />
                                <Area type="monotone" dataKey="revenue" stroke="#DC143C" strokeWidth={2} fill="url(#sales)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </Panel>

                <Panel title="Expenses by category">
                    <ul className="space-y-2">
                        {(stats.expenseByCategory || []).length === 0 && (
                            <li className="py-6 text-center text-xs text-muted">Nothing recorded yet.</li>
                        )}
                        {(stats.expenseByCategory || []).map((row) => (
                            <li key={row.name} className="flex items-center justify-between text-sm">
                                <span className="truncate">{row.name}</span>
                                <span className="tabular-nums font-semibold">{money(row.value)}</span>
                            </li>
                        ))}
                    </ul>
                </Panel>
            </div>

            <div className="mt-3 grid gap-3 lg:grid-cols-2">
                <Panel
                    title="Best sellers at the counter"
                    action={
                        <Link to="/admin-main/sales" className="text-xs font-bold text-primary">
                            All sales
                        </Link>
                    }
                >
                    <TableWrap>
                        <thead>
                            <tr>
                                <Th>Product</Th>
                                <Th>Pieces</Th>
                                <Th>Revenue</Th>
                            </tr>
                        </thead>
                        <tbody>
                            {(stats.topSellers || []).length === 0 && <EmptyRow colSpan={3} message="No counter sales yet." />}
                            {(stats.topSellers || []).map((row) => (
                                <tr key={row._id || row.name}>
                                    <Td className="font-semibold">{row._id}</Td>
                                    <Td className="tabular-nums">{row.units}</Td>
                                    <Td className="tabular-nums">{money(row.revenue)}</Td>
                                </tr>
                            ))}
                        </tbody>
                    </TableWrap>
                </Panel>

                <Panel
                    title="Refill these"
                    action={
                        <Link to="/admin-main/products" className="text-xs font-bold text-primary">
                            Manage stock
                        </Link>
                    }
                >
                    <TableWrap>
                        <thead>
                            <tr>
                                <Th>Product</Th>
                                <Th>Left</Th>
                                <Th>Alert at</Th>
                            </tr>
                        </thead>
                        <tbody>
                            {(stats.lowStockProducts || []).length === 0 && (
                                <EmptyRow colSpan={3} message="Everything is above its alert level." />
                            )}
                            {(stats.lowStockProducts || []).map((p) => (
                                <tr key={p._id}>
                                    <Td className="font-semibold">{p.name}</Td>
                                    <Td className="tabular-nums text-primary">{p.availableStock}</Td>
                                    <Td className="tabular-nums text-muted">{p.lowStockThreshold}</Td>
                                </tr>
                            ))}
                        </tbody>
                    </TableWrap>
                </Panel>
            </div>
        </>
    );
};

export default Dashboard;
