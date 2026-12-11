import { Link } from "react-router-dom";
import cn from "../../lib/cn";

/** One consistent "there is nothing here yet" block, with a way forward. */
const EmptyState = ({ icon: Icon, title, message, actionLabel, actionTo, onAction, className }) => (
    <div className={cn("flex flex-col items-center px-6 py-14 text-center", className)}>
        {Icon && (
            <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-alt text-muted">
                <Icon size={26} aria-hidden="true" />
            </span>
        )}
        <h2 className="text-lg font-bold tracking-tight">{title}</h2>
        {message && <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{message}</p>}
        {actionLabel && actionTo && (
            <Link to={actionTo} className="btn-primary mt-6">
                {actionLabel}
            </Link>
        )}
        {actionLabel && onAction && !actionTo && (
            <button type="button" onClick={onAction} className="btn-primary mt-6">
                {actionLabel}
            </button>
        )}
    </div>
);

export default EmptyState;
