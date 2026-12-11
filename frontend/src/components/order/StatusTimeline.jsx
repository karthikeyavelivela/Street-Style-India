import { Check, Package, PackageCheck, Truck, XCircle, RotateCcw } from "lucide-react";
import cn from "../../lib/cn";
import { dateTime } from "../../lib/format";

const HAPPY_PATH = [
    { status: "Placed", icon: Check, label: "Order placed" },
    { status: "Packed", icon: Package, label: "Packed" },
    { status: "Shipped", icon: Truck, label: "Shipped" },
    { status: "Delivered", icon: PackageCheck, label: "Delivered" },
];

const OFF_PATH = {
    Cancelled: { icon: XCircle, label: "Cancelled" },
    Returned: { icon: RotateCcw, label: "Returned" },
};

/**
 * Shows the four normal steps, marking each one done when the order's own
 * history has it. Cancelled and Returned are shown as a final off-path step.
 */
const StatusTimeline = ({ status, history = [] }) => {
    const seen = new Map(history.map((h) => [h.status, h]));
    const reachedIndex = HAPPY_PATH.reduce((last, step, index) => (seen.has(step.status) ? index : last), -1);
    const offPath = OFF_PATH[status];

    return (
        <ol className="space-y-0">
            {HAPPY_PATH.map((step, index) => {
                const entry = seen.get(step.status);
                const done = Boolean(entry);
                const current = index === reachedIndex && !offPath;
                const Icon = step.icon;

                return (
                    <li key={step.status} className="flex gap-3">
                        <div className="flex flex-col items-center">
                            <span
                                className={cn(
                                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2",
                                    done ? "border-primary bg-primary text-white" : "border-line text-muted"
                                )}
                            >
                                <Icon size={15} />
                            </span>
                            {index < HAPPY_PATH.length - 1 && (
                                <span
                                    className={cn(
                                        "w-0.5 flex-1 min-h-8",
                                        index < reachedIndex ? "bg-primary" : "bg-line"
                                    )}
                                />
                            )}
                        </div>

                        <div className="pb-6 pt-1.5">
                            <p className={cn("text-sm font-semibold", done ? "text-ink" : "text-muted")}>
                                {step.label}
                                {current && (
                                    <span className="ml-2 rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-bold uppercase text-primary">
                                        Now
                                    </span>
                                )}
                            </p>
                            {entry && <p className="mt-0.5 text-xs text-muted">{dateTime(entry.at)}</p>}
                            {entry?.note && <p className="mt-0.5 text-xs text-muted">{entry.note}</p>}
                        </div>
                    </li>
                );
            })}

            {offPath && (
                <li className="flex gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-primary-50 text-primary">
                        <offPath.icon size={15} />
                    </span>
                    <div className="pt-1.5">
                        <p className="text-sm font-semibold text-primary">{offPath.label}</p>
                        {seen.get(status) && <p className="mt-0.5 text-xs text-muted">{dateTime(seen.get(status).at)}</p>}
                        {seen.get(status)?.note && (
                            <p className="mt-0.5 text-xs text-muted">{seen.get(status).note}</p>
                        )}
                    </div>
                </li>
            )}
        </ol>
    );
};

export default StatusTimeline;
