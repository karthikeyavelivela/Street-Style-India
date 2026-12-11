import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const FullPageSpinner = () => (
    <div className="flex min-h-[60vh] items-center justify-center">
        <span className="h-9 w-9 animate-spin rounded-full border-2 border-line border-t-primary" role="status">
            <span className="sr-only">Loading</span>
        </span>
    </div>
);

/** Sends a signed-out visitor to /login and brings them back afterwards. */
const RequireAuth = ({ children, adminOnly = false }) => {
    const { isAuthenticated, isAdmin, loading } = useAuth();
    const location = useLocation();

    if (loading) return <FullPageSpinner />;

    if (!isAuthenticated) {
        return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
    }

    if (adminOnly && !isAdmin) return <Navigate to="/" replace />;

    return children;
};

export { FullPageSpinner };
export default RequireAuth;
