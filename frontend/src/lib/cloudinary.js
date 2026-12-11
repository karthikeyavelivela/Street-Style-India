const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "";

const isCloudinary = (url) => typeof url === "string" && url.includes("res.cloudinary.com");
const isUnsplash = (url) => typeof url === "string" && url.includes("images.unsplash.com");

/**
 * Asks the image host for a right-sized, modern-format image instead of the
 * original upload. Cuts a typical product photo from ~900 KB to ~45 KB.
 */
export const imageUrl = (url, { width = 600, height, quality = "auto", crop = "fill" } = {}) => {
    if (!url) return "";

    if (isCloudinary(url)) {
        const parts = url.split("/upload/");
        if (parts.length !== 2) return url;
        const transform = [
            "f_auto",
            `q_${quality}`,
            `w_${width}`,
            ...(height ? [`h_${height}`, `c_${crop}`, "g_auto"] : ["c_limit"]),
            "dpr_auto",
        ].join(",");
        return `${parts[0]}/upload/${transform}/${parts[1]}`;
    }

    if (isUnsplash(url)) {
        const base = url.split("?")[0];
        return `${base}?auto=format&fit=crop&q=75&w=${width}${height ? `&h=${height}` : ""}`;
    }

    return url;
};

/** srcset for responsive images, so a 360px phone never downloads a 1200px file. */
export const imageSrcSet = (url, widths = [320, 480, 640, 900, 1200], options = {}) => {
    if (!url || (!isCloudinary(url) && !isUnsplash(url))) return undefined;
    return widths.map((w) => `${imageUrl(url, { ...options, width: w })} ${w}w`).join(", ");
};

/** Tiny blurred version used as a placeholder behind a loading image. */
export const blurUrl = (url) => (url ? imageUrl(url, { width: 24, quality: "30" }) : "");

/** Builds the signed-upload POST body from a signature the backend handed us. */
export const buildSignedUpload = (file, signature) => {
    const form = new FormData();
    form.append("file", file);
    form.append("api_key", signature.apiKey);
    form.append("timestamp", signature.timestamp);
    form.append("signature", signature.signature);
    form.append("folder", signature.folder);
    return form;
};
