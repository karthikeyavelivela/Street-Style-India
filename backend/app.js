import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import mongoSanitize from "express-mongo-sanitize";
import mongoose from "mongoose";

import env from "./config/env.js";
import { dbState } from "./config/db.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { errorHandler, notFound } from "./middleware/error.js";
import { razorpayWebhook } from "./controllers/orderController.js";

import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import adminMainRoutes from "./routes/adminMainRoutes.js";
import sectionRoutes from "./routes/sectionRoutes.js";

const buildApp = () => {
    const app = express();

    if (env.TRUST_PROXY) app.set("trust proxy", 1);

    app.use(
        helmet({
            // The API serves JSON only; the frontend is a separate origin/app.
            contentSecurityPolicy: false,
            crossOriginResourcePolicy: { policy: "cross-origin" },
            referrerPolicy: { policy: "strict-origin-when-cross-origin" },
        })
    );
    app.use(compression());

    /**
     * CORS: only the origins listed in CORS_ORIGINS. Never "*".
     * Same-origin calls (the Vercel rewrite in production, and server-to-server
     * calls like the Razorpay webhook) arrive with no Origin header at all.
     */
    app.use(
        cors({
            origin(origin, callback) {
                if (!origin) return callback(null, true);
                if (env.corsOrigins.includes(origin)) return callback(null, true);
                if (!env.isProd && /^http:\/\/localhost:\d+$/.test(origin)) return callback(null, true);
                return callback(new Error(`Origin not allowed by CORS: ${origin}`));
            },
            credentials: true,
            methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
            optionsSuccessStatus: 204,
        })
    );

    // Webhook needs the raw bytes for its HMAC check, so it is mounted first.
    app.post(
        "/api/orders/razorpay-webhook",
        express.raw({ type: "application/json", limit: "1mb" }),
        razorpayWebhook
    );

    app.use(express.json({ limit: "1mb" }));
    app.use(express.urlencoded({ extended: true, limit: "1mb" }));
    app.use(cookieParser());
    app.use(mongoSanitize({ allowDots: true }));
    if (!env.isTest) app.use(morgan(env.isProd ? "combined" : "dev"));

    /**
     * Blocks cross-site state-changing requests. Cookies are SameSite=Lax so
     * the browser already refuses to send them cross-site on POST; this is the
     * server-side backstop.
     */
    app.use("/api", (req, res, next) => {
        if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
        const origin = req.headers.origin;
        if (!origin) return next();
        if (env.corsOrigins.includes(origin)) return next();
        if (!env.isProd && /^http:\/\/localhost:\d+$/.test(origin)) return next();
        return res.status(403).json({ message: "Request blocked: unrecognised origin" });
    });

    app.use("/api", apiLimiter);

    // Health check: used by Render and by uptime monitoring.
    app.get("/api/health", (req, res) => {
        const db = dbState();
        res.status(db === "connected" ? 200 : 503).json({
            status: db === "connected" ? "ok" : "degraded",
            db,
            uptimeSeconds: Math.round(process.uptime()),
            version: process.env.npm_package_version || "2.0.0",
            env: env.NODE_ENV,
            razorpay: env.razorpayEnabled,
            cloudinary: env.cloudinaryEnabled,
            timestamp: new Date().toISOString(),
        });
    });

    app.get("/", (req, res) =>
        res.json({ name: "Street Style India API", health: "/api/health" })
    );

    app.use("/api/auth", authRoutes);
    app.use("/api/products", productRoutes);
    app.use("/api/cart", cartRoutes);
    app.use("/api/orders", orderRoutes);
    app.use("/api/reviews", reviewRoutes);
    app.use("/api/admin", adminRoutes);
    app.use("/api/admin-main", adminMainRoutes);
    app.use("/api/sections", sectionRoutes);

    app.use(notFound);
    app.use(errorHandler);

    return app;
};

export const closeApp = async () => {
    await mongoose.connection.close();
};

export default buildApp;
