import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/**
 * Light / dark theme.
 *
 * The choice is remembered in localStorage. Until the shopper picks one we
 * follow the device setting and keep following it, so a phone that switches to
 * dark in the evening switches the shop with it.
 *
 * The class is applied to <html> by a small script in index.html before React
 * mounts, which is what stops the white flash on a dark-mode phone.
 */
const KEY = "ssi-theme";
const ThemeContext = createContext(null);

const systemPrefersDark = () =>
    typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches;

const readStored = () => {
    try {
        const saved = localStorage.getItem(KEY);
        return saved === "dark" || saved === "light" ? saved : null;
    } catch {
        return null;
    }
};

export const ThemeProvider = ({ children }) => {
    const [choice, setChoice] = useState(readStored); // "light" | "dark" | null (follow device)
    const [systemDark, setSystemDark] = useState(systemPrefersDark);

    const theme = choice ?? (systemDark ? "dark" : "light");

    /* Follow the device while the shopper has not chosen for themselves. */
    useEffect(() => {
        const query = window.matchMedia?.("(prefers-color-scheme: dark)");
        if (!query) return undefined;
        const onChange = (event) => setSystemDark(event.matches);
        query.addEventListener("change", onChange);
        return () => query.removeEventListener("change", onChange);
    }, []);

    useEffect(() => {
        const root = document.documentElement;
        root.classList.toggle("dark", theme === "dark");
        root.style.colorScheme = theme;
        /* Paints the phone's address bar to match the page. */
        document
            .querySelector('meta[name="theme-color"]')
            ?.setAttribute("content", theme === "dark" ? "#100e0d" : "#ffffff");
    }, [theme]);

    const setTheme = useCallback((next) => {
        setChoice(next);
        try {
            if (next) localStorage.setItem(KEY, next);
            else localStorage.removeItem(KEY);
        } catch {
            /* Private mode: the choice simply lasts for this visit. */
        }
    }, []);

    const toggle = useCallback(() => setTheme(theme === "dark" ? "light" : "dark"), [setTheme, theme]);

    const value = useMemo(
        () => ({ theme, isDark: theme === "dark", followsDevice: choice === null, setTheme, toggle }),
        [theme, choice, setTheme, toggle]
    );

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) throw new Error("useTheme must be used inside ThemeProvider");
    return context;
};

export default ThemeContext;
