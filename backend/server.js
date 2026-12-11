import buildApp from "./app.js";
import connectDB from "./config/db.js";
import env from "./config/env.js";
import { allowedOriginCount } from "./config/origins.js";

const start = async () => {
    const app = buildApp();

    // An empty CORS_ORIGINS in production means every browser call from the
    // storefront is refused, which looks like a broken site rather than a
    // missing variable. Say so at startup instead of once per failed request.
    if (env.isProd && allowedOriginCount === 0) {
        console.warn(
            "CORS_ORIGINS is empty: browser requests that send an Origin header will be refused. " +
                "Set it to your site's URL, e.g. https://your-site.vercel.app"
        );
    }

    // Listen first so Render's port check and /api/health always answer,
    // even while the database is still coming up.
    const server = app.listen(env.PORT, () => {
        console.log(`Street Style India API listening on port ${env.PORT} (${env.NODE_ENV})`);
    });

    try {
        await connectDB();
    } catch (error) {
        console.error("Could not reach MongoDB on startup:", error.message);
        console.error("The server stays up and /api/health reports 'degraded' until the DB is reachable.");
    }

    const shutdown = (signal) => async () => {
        console.log(`${signal} received, shutting down...`);
        server.close(() => process.exit(0));
        setTimeout(() => process.exit(1), 10000);
    };

    process.on("SIGTERM", shutdown("SIGTERM"));
    process.on("SIGINT", shutdown("SIGINT"));
    process.on("unhandledRejection", (reason) => {
        console.error("Unhandled rejection:", reason);
    });
};

start();
