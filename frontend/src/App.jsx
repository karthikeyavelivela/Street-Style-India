import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import Layout from "./components/layout/Layout";
import ScrollToTop from "./components/layout/ScrollToTop";
import RequireAuth, { FullPageSpinner } from "./components/layout/RequireAuth";

/* Storefront — Home is eager so the first paint needs no extra round trip. */
import Home from "./pages/Home";

const Shop = lazy(() => import("./pages/Shop"));
const ProductDetails = lazy(() => import("./pages/ProductDetails"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const Profile = lazy(() => import("./pages/Profile"));
const MyOrders = lazy(() => import("./pages/MyOrders"));
const OrderDetails = lazy(() => import("./pages/OrderDetails"));

const Login = lazy(() => import("./pages/auth/Login"));
const Register = lazy(() => import("./pages/auth/Register"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"));

const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Blog = lazy(() => import("./pages/Blog"));
const FAQ = lazy(() => import("./pages/FAQ"));
const Shipping = lazy(() => import("./pages/Shipping"));
const Returns = lazy(() => import("./pages/Returns"));
const NotFound = lazy(() => import("./pages/NotFound"));

/* Both admin areas load as their own chunks: a customer never downloads them. */
const Admin = lazy(() => import("./pages/admin/Admin"));
const AdminMain = lazy(() => import("./pages/admin-main/AdminMain"));

const AppRoutes = () => {
    const { pathname } = useLocation();

    // The admin areas bring their own shell, so the storefront chrome is skipped.
    if (pathname.startsWith("/admin-main")) {
        return (
            <Suspense fallback={<FullPageSpinner />}>
                <Routes>
                    <Route path="/admin-main/*" element={<AdminMain />} />
                </Routes>
            </Suspense>
        );
    }

    if (pathname.startsWith("/admin")) {
        return (
            <Suspense fallback={<FullPageSpinner />}>
                <Routes>
                    <Route path="/admin/*" element={<Admin />} />
                </Routes>
            </Suspense>
        );
    }

    return (
        <Layout>
            <Suspense fallback={<FullPageSpinner />}>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/shop" element={<Shop />} />
                    <Route path="/shop/:category" element={<Shop />} />
                    <Route path="/product/:id" element={<ProductDetails />} />
                    <Route path="/cart" element={<Cart />} />

                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/reset-password" element={<ResetPassword />} />

                    <Route
                        path="/checkout"
                        element={
                            <RequireAuth>
                                <Checkout />
                            </RequireAuth>
                        }
                    />
                    <Route
                        path="/wishlist"
                        element={
                            <RequireAuth>
                                <Wishlist />
                            </RequireAuth>
                        }
                    />
                    <Route
                        path="/profile"
                        element={
                            <RequireAuth>
                                <Profile />
                            </RequireAuth>
                        }
                    />
                    <Route
                        path="/my-orders"
                        element={
                            <RequireAuth>
                                <MyOrders />
                            </RequireAuth>
                        }
                    />
                    {/* Kept so older links and bookmarks still work. */}
                    <Route
                        path="/orders"
                        element={
                            <RequireAuth>
                                <MyOrders />
                            </RequireAuth>
                        }
                    />
                    <Route
                        path="/order/:id"
                        element={
                            <RequireAuth>
                                <OrderDetails />
                            </RequireAuth>
                        }
                    />

                    <Route path="/about" element={<About />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/blog" element={<Blog />} />
                    <Route path="/faq" element={<FAQ />} />
                    <Route path="/shipping" element={<Shipping />} />
                    <Route path="/returns" element={<Returns />} />

                    <Route path="*" element={<NotFound />} />
                </Routes>
            </Suspense>
        </Layout>
    );
};

const App = () => (
    <BrowserRouter>
        <ScrollToTop />
        <AppRoutes />
    </BrowserRouter>
);

export default App;
