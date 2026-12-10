import env from "../config/env.js";
import ApiError from "../utils/ApiError.js";

export const notFound = (req, res, next) => {
    next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || "Something went wrong";
    let details = err.details;

    if (err.name === "CastError" && err.kind === "ObjectId") {
        statusCode = 400;
        message = "Invalid id";
    } else if (err.code === 11000) {
        statusCode = 409;
        const field = Object.keys(err.keyPattern || {})[0] || "value";
        message = `That ${field} is already in use`;
    } else if (err.name === "ValidationError") {
        statusCode = 400;
        message = "Please check the highlighted fields";
        details = Object.values(err.errors || {}).map((e) => ({ field: e.path, message: e.message }));
    }

    if (statusCode >= 500) {
        console.error(`[${req.method} ${req.originalUrl}]`, err);
        if (!err.expected) message = "Something went wrong on our side. Please try again.";
    }

    res.status(statusCode).json({
        message,
        ...(details ? { details } : {}),
        ...(env.isProd ? {} : { stack: err.stack }),
    });
};
