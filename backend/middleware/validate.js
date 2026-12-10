import ApiError from "../utils/ApiError.js";

/**
 * Validates and REPLACES req.body/query/params with the parsed result,
 * so controllers only ever see known, coerced fields.
 */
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
        if (key === "query") {
            // req.query has only a getter on Express 5-style setups; assign fields instead.
            Object.keys(req.query).forEach((k) => delete req.query[k]);
            Object.assign(req.query, result.data);
        } else {
            req[key] = result.data;
        }
    }
    return next();
};

export default validate;
