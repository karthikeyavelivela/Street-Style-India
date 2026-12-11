const inr = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
});

export const money = (value) => inr.format(Math.round(Number(value) || 0));

export const dateLong = (value) =>
    new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export const dateTime = (value) =>
    new Date(value).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
    });

export const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];

export const sortSizes = (sizes = []) =>
    [...sizes].sort((a, b) => {
        const av = SIZE_ORDER.indexOf(a.size ?? a);
        const bv = SIZE_ORDER.indexOf(b.size ?? b);
        return (av === -1 ? 99 : av) - (bv === -1 ? 99 : bv);
    });

/** Rupees saved against MRP, for the "you save" line. */
export const savings = (mrp, price) => Math.max(0, Math.round((mrp || 0) - (price || 0)));

export const COLOR_SWATCHES = {
    black: "#111111",
    white: "#ffffff",
    "off white": "#f3f0e7",
    beige: "#d9c9b3",
    grey: "#9a9a9a",
    gray: "#9a9a9a",
    charcoal: "#36454f",
    olive: "#6b7a4f",
    maroon: "#7b2233",
    navy: "#1f2a44",
    red: "#dc143c",
    brown: "#5c4033",
};

export const swatchFor = (color, hex) => hex || COLOR_SWATCHES[String(color).toLowerCase()] || "#cccccc";
