import { Link } from "react-router-dom";
import Seo from "../components/ui/Seo";

const NotFound = () => (
    <>
        <Seo title="Page not found" noIndex />

        <div className="shell flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
            <p className="font-display text-6xl text-primary">404</p>
            <h1 className="mt-3 font-display text-2xl">THIS PAGE WENT OUT OF STOCK</h1>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
                The link is broken or the page has moved. The racks are still full though.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                <Link to="/shop" className="btn-primary">
                    Shop the drop
                </Link>
                <Link to="/" className="btn-outline">
                    Back home
                </Link>
            </div>
        </div>
    </>
);

export default NotFound;
