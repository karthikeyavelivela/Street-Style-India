import { Navigate, Route, Routes } from "react-router-dom";
import { LayoutDashboard, LayoutTemplate, MessageSquare, Package, ShoppingCart, Users } from "lucide-react";
import AdminShell from "../../components/admin/AdminShell";
import { FullPageSpinner } from "../../components/layout/RequireAuth";
import Seo from "../../components/ui/Seo";
import { useAuth } from "../../context/AuthContext";
import Dashboard from "./Dashboard";
import Products from "./Products";
import Orders from "./Orders";
import Users_ from "./Users";
import Reviews from "./Reviews";
import Sections from "./Sections";

const NAV = [
    { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/admin/products", label: "Products", icon: Package },
    { to: "/admin/orders", label: "Orders", icon: ShoppingCart },
    { to: "/admin/users", label: "Customers", icon: Users },
    { to: "/admin/reviews", label: "Reviews", icon: MessageSquare },
    { to: "/admin/sections", label: "Home sections", icon: LayoutTemplate },
];

/** The store admin area. Access is checked here and again on every API call. */
const Admin = () => {
    const { user, isAdmin, loading, logout } = useAuth();

    if (loading) return <FullPageSpinner />;
    if (!user) return <Navigate to="/login" replace state={{ from: "/admin" }} />;
    if (!isAdmin) return <Navigate to="/" replace />;

    return (
        <>
            <Seo title="Admin" noIndex />
            <AdminShell title="Store admin" subtitle="Street Style India" user={user.name} nav={NAV} onLogout={logout}>
                <Routes>
                    <Route index element={<Dashboard />} />
                    <Route path="products" element={<Products />} />
                    <Route path="orders" element={<Orders />} />
                    <Route path="users" element={<Users_ />} />
                    <Route path="reviews" element={<Reviews />} />
                    <Route path="sections" element={<Sections />} />
                    <Route path="*" element={<Navigate to="/admin" replace />} />
                </Routes>
            </AdminShell>
        </>
    );
};

export default Admin;
