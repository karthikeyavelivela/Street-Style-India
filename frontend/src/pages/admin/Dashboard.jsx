import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { AlertTriangle, IndianRupee, Package, ShoppingCart, Users } from "lucide-react";
import api, { errorMessage } from "../../lib/api";
import { PanelHeader, Panel, StatCard, TableWrap, Td, Th, EmptyRow } from "../../components/admin/Bits";
import StatusBadge from "../../components/order/StatusBadge";
import { RowSkeleton } from "../../components/ui/Skeleton";
import { dateLong, money } from "../../lib/format";
import { useToast } from "../../context/ToastContext";

const PIE_COLORS = ["#DC143C", "#5C4033", "#E8637F", "#8A6A55", "#F3A3B4", "#B08968"];

const Dashboard = () => {
    const toast = useToast();
    const [stats, setStats] = useState(null);

    useEffect(() => {
        api.get("/admin/dashboard")
            .then(({ data }) => setStats(data))
            .catch((error) => toast.error(errorMessage(error, "Could not load the dashboard")));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!stats) return <RowSkeleton rows={4} />;

    const statusRows = Object.entries(stats.ordersByStatus || {}).map(([name, value]) => ({ name, value }));

    return (
        <>
            <PanelHeader title="DASHBOARD" subtitle="Live numbers from your store" />

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                <StatCard label="Today" value={money(stats.todayRevenue)} hint={`${stats.todayOrders} orders`} icon={IndianRupee} tone="primary" />
                <StatCard label="This week" value={money(stats.weeklyRevenue)} hint={`${stats.weeklyOrders} orders`} icon={IndianRupee} />
                <StatCard label="This month" value={money(stats.monthlyRevenue)} hint={`${stats.monthlyOrders} orders`} icon={IndianRupee} />
                <StatCard label="All time" value={money(stats.totalRevenue)} hint={`${stats.totalOrders} orders`} icon={ShoppingCart} />
                <StatCard label="Products" value={stats.totalProducts} icon={Package} />
                <StatCard label="Customers" value={stats.totalUsers} icon={Users} />
                <StatCard label="Reviews" value={stats.totalReviews} hint={`${stats.pendingReviews} hidden`} />
                <StatCard
                    label="Low stock"
                    value={stats.lowStockProducts?.length || 0}
                    hint="at or below the alert level"
                    icon={AlertTriangle}
                    tone={stats.lowStockProducts?.length ? "primary" : "default"}
                />
            </div>

            <div className="mt-4 grid gap-3 lg:grid-cols-3">
                <Panel title="Revenue, last 12 months" className="lg:col-span-2">
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={stats.revenueData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" vertical={false} />
                                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#666666" />
                                <YAxis tick={{ fontSize: 11 }} stroke="#666666" width={60} />
                                <Tooltip formatter={(value, key) => (key === "revenue" ? money(value) : value)} />
                                <Line type="monotone" dataKey="revenue" stroke="#DC143C" strokeWidth={2.5} dot={false} />
                                <Line type="monotone" dataKey="orders" stroke="#5C4033" strokeWidth={1.5} dot={false} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </Panel>

                <Panel title="Orders by status">
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={statusRows}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" vertical={false} />
                                <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="#666666" />
                                <YAxis tick={{ fontSize: 11 }} stroke="#666666" width={30} allowDecimals={false} />
                                <Tooltip />
                                <Bar dataKey="value" fill="#DC143C" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Panel>
            </div>

            <div className="mt-3 grid gap-3 lg:grid-cols-3">
                <Panel title="Top products" className="lg:col-span-2">
                    <TableWrap>
                        <thead>
                            <tr>
                                <Th>Product</Th>
                                <Th>Sold</Th>
                                <Th>Revenue</Th>
                            </tr>
                        </thead>
                        <tbody>
                            {(stats.topProducts || []).length === 0 && <EmptyRow colSpan={3} message="No sales yet." />}
                            {(stats.topProducts || []).map((p) => (
                                <tr key={p._id || p.name}>
                                    <Td className="font-semibold">{p.name}</Td>
                                    <Td className="tabular-nums">{p.unitsSold ?? 0}</Td>
                                    <Td className="tabular-nums">{money(p.revenue)}</Td>
                                </tr>
                            ))}
                        </tbody>
                    </TableWrap>
                </Panel>

                <Panel title="Products by category">
                    <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={stats.categoryData}
                                    dataKey="value"
                                    nameKey="name"
                                    innerRadius={38}
                                    outerRadius={72}
                                    paddingAngle={2}
                                >
                                    {(stats.categoryData || []).map((entry, index) => (
                                        <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <ul className="mt-2 space-y-1">
                        {(stats.categoryData || []).slice(0, 6).map((entry, index) => (
                            <li key={entry.name} className="flex items-center gap-2 text-xs">
                                <span
                                    className="h-2.5 w-2.5 rounded-full"
                                    style={{ background: PIE_COLORS[index % PIE_COLORS.length] }}
                                />
                                <span className="flex-1 truncate">{entry.name}</span>
                                <span className="tabular-nums text-muted">{entry.value}</span>
                            </li>
                        ))}
                    </ul>
                </Panel>
            </div>

            <div className="mt-3 grid gap-3 lg:grid-cols-2">
                <Panel
                    title="Latest orders"
                    action={
                        <Link to="/admin/orders" className="text-xs font-bold text-primary">
                            See all
                        </Link>
                    }
                >
                    <TableWrap>
                        <thead>
                            <tr>
                                <Th>Order</Th>
                                <Th>Customer</Th>
                                <Th>Total</Th>
                                <Th>Status</Th>
                            </tr>
                        </thead>
                        <tbody>
                            {(stats.recentOrders || []).length === 0 && <EmptyRow colSpan={4} message="No orders yet." />}
                            {(stats.recentOrders || []).map((order) => (
                                <tr key={order._id}>
                                    <Td>
                                        <span className="font-semibold">#{order.orderNumber}</span>
                                        <span className="block text-[11px] text-muted">{dateLong(order.createdAt)}</span>
                                    </Td>
                                    <Td className="text-xs">{order.userId?.name || "—"}</Td>
                                    <Td className="tabular-nums">{money(order.totalAmount)}</Td>
                                    <Td>
                                        <StatusBadge status={order.status} />
                                    </Td>
                                </tr>
                            ))}
                        </tbody>
                    </TableWrap>
                </Panel>

                <Panel
                    title="Low stock"
                    action={
                        <Link to="/admin/products" className="text-xs font-bold text-primary">
                            Manage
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
                                <EmptyRow colSpan={3} message="Every product is above its alert level." />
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
