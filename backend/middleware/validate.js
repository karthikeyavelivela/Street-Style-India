import ApiError from "../utils/ApiError.js";

/**
 * Validates and REPLACES req.body/query/params with the parsed result, so
 * controllers only ever see known, coerced fields.
 *
 * req.query is a lazy getter on Express 5, so it is redefined rather than
 * mutated.
 */
const assign = (req, key, data) => {
    if (key === "query" || key === "params") {
        Object.defineProperty(req, key, {
            value: data,
            writable: true,
            configurable: true,
            enumerable: true,
        });
    } else {
        req[key] = data;
    }
};

const validate = (schemas) => (req, res, next) => {
    for (const key of ["body", "query", "params"]) {
        const schema = schemas[key];
        if (!schema) continue;
        const result = schema.safeParse(req[key]);
        if (!result.success) {
            const details = result.error.issues.map((i) => ({
                field: i.path.join(".") || key,
                message: i.message,
            }));
            return next(ApiError.badRequest("Please check the highlighted fields", details));
        }
        assign(req, key, result.data);
    }
    return next();
};

export default validate;
