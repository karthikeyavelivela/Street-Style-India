import { ChevronDown } from "lucide-react";
import { useState } from "react";
import cn from "../../lib/cn";
import { money, sortSizes, swatchFor } from "../../lib/format";

const Group = ({ title, children, defaultOpen = true }) => {
    const [open, setOpen] = useState(defaultOpen);
    return (
        <section className="border-b border-line py-3">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="flex min-h-11 w-full items-center justify-between text-left"
                aria-expanded={open}
            >
                <span className="text-xs font-bold uppercase tracking-widest">{title}</span>
                <ChevronDown size={16} className={cn("text-muted transition-transform", open && "rotate-180")} />
            </button>
            {open && <div className="pt-2">{children}</div>}
        </section>
    );
};

/** Shared by the desktop sidebar and the mobile bottom sheet. */
const FilterPanel = ({ meta, filters, onChange }) => {
    const toggleIn = (key, value) => {
        const current = filters[key] ? filters[key].split(",") : [];
        const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
        onChange({ [key]: next.join(",") || undefined });
    };

    const isOn = (key, value) => (filters[key] || "").split(",").includes(value);

    const maxPrice = meta?.maxPrice || 5000;
    const currentMax = Number(filters.maxPrice || maxPrice);

    return (
        <div>
            <Group title="Category">
                <ul className="space-y-0.5">
                    {(meta?.categories || []).map((category) => (
                        <li key={category}>
                            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                                <input
                                    type="checkbox"
                                    checked={isOn("category", category)}
                                    onChange={() => toggleIn("category", category)}
                                    className="h-4.5 w-4.5 accent-[var(--color-primary)]"
                                />
                                {category}
                            </label>
                        </li>
                    ))}
                </ul>
            </Group>

            <Group title="Size">
                <div className="flex flex-wrap gap-2">
                    {sortSizes(meta?.sizes || []).map((size) => (
                        <button
                            key={size}
                            type="button"
                            onClick={() => toggleIn("sizes", size)}
                            aria-pressed={isOn("sizes", size)}
                            className={cn("chip min-w-12 justify-center", isOn("sizes", size) && "chip-active")}
                        >
                            {size}
                        </button>
                    ))}
                </div>
            </Group>

            <Group title="Colour">
                <div className="flex flex-wrap gap-2">
                    {(meta?.colors || []).map((color) => (
                        <button
                            key={color}
                            type="button"
                            onClick={() => toggleIn("colors", color)}
                            aria-pressed={isOn("colors", color)}
                            className={cn("chip", isOn("colors", color) && "chip-active")}
                        >
                            <span
                                className="h-3.5 w-3.5 rounded-full border border-line"
                                style={{ backgroundColor: swatchFor(color) }}
                            />
                            {color}
                        </button>
                    ))}
                </div>
            </Group>

            <Group title="Price">
                <label className="label" htmlFor="price-range">
                    Up to {money(currentMax)}
                </label>
                <input
                    id="price-range"
                    type="range"
                    min={meta?.minPrice || 0}
                    max={maxPrice}
                    step={100}
                    value={currentMax}
                    onChange={(e) =>
                        onChange({
                            maxPrice: Number(e.target.value) >= maxPrice ? undefined : e.target.value,
                        })
                    }
                    className="h-11 w-full accent-[var(--color-primary)]"
                />
                <div className="flex justify-between text-xs text-muted">
                    <span>{money(meta?.minPrice || 0)}</span>
                    <span>{money(maxPrice)}</span>
                </div>
            </Group>

            <Group title="Availability" defaultOpen={false}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                    <input
                        type="checkbox"
                        checked={filters.inStock === "true"}
                        onChange={(e) => onChange({ inStock: e.target.checked ? "true" : undefined })}
                        className="h-4.5 w-4.5 accent-[var(--color-primary)]"
                    />
                    In stock only
                </label>
            </Group>
        </div>
    );
};

export default FilterPanel;
