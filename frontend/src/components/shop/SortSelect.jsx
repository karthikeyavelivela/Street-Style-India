const OPTIONS = [
    { value: "latest", label: "Newest first" },
    { value: "popular", label: "Most popular" },
    { value: "rating", label: "Best rated" },
    { value: "price-asc", label: "Price: low to high" },
    { value: "price-desc", label: "Price: high to low" },
    { value: "name", label: "Name: A to Z" },
];

const SortSelect = ({ value = "latest", onChange, className }) => (
    <label className={className}>
        <span className="sr-only">Sort products</span>
        <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="field h-11 min-h-11 w-full appearance-none bg-surface pr-9 text-sm font-semibold"
            style={{
                backgroundImage:
                    "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23666' stroke-width='2'><polyline points='6 9 12 15 18 9'/></svg>\")",
                backgroundRepeat: "no-repeat",
                backgroundPosition: "right 12px center",
            }}
        >
            {OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                    {option.label}
                </option>
            ))}
        </select>
    </label>
);

export { OPTIONS as SORT_OPTIONS };
export default SortSelect;
