import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/** Every navigation starts at the top, the way a real site behaves. */
const ScrollToTop = () => {
    const { pathname, search } = useLocation();

    useEffect(() => {
        window.scrollTo({ top: 0, behavior: "instant" });
    }, [pathname, search]);

    return null;
};

export default ScrollToTop;
