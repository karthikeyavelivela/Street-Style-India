import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

/**
 * One button, two states. Labelled for screen readers because the icon alone
 * does not say what pressing it will do.
 */
const ThemeToggle = ({ className = "" }) => {
    const { isDark, toggle } = useTheme();

    return (
        <button
            type="button"
            onClick={toggle}
            aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
            title={isDark ? "Light theme" : "Dark theme"}
            className={`flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-surface-alt ${className}`}
        >
            {isDark ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
        </button>
    );
};

export default ThemeToggle;
