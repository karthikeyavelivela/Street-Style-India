/**
 * Strips Mongo operator injection from anything the client sends.
 *
 * Any key starting with "$" (e.g. {"email": {"$ne": null}}) or containing "."
 * is removed. Objects are cleaned in place so Express 5's lazy req.query
 * getter keeps working.
 */
const clean = (value, depth = 0) => {
    if (depth > 8 || value === null || typeof value !== "object") return;

    if (Array.isArray(value)) {
        value.forEach((v) => clean(v, depth + 1));
        return;
    }

    for (const key of Object.keys(value)) {
        if (key.startsWith("$") || key.includes(".")) {
            delete value[key];
            continue;
        }
        clean(value[key], depth + 1);
    }
};

const sanitize = (req, res, next) => {
    clean(req.body);
    clean(req.params);
    // Touching req.query materialises it once; cleaning that object is enough.
    try {
        clean(req.query);
    } catch {
        /* nothing to clean */
    }
    next();
};

export default sanitize;
