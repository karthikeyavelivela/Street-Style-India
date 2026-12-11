import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * The app always calls the API at the relative path /api, so the browser only
 * ever sees one origin and session cookies stay first-party (works on iOS
 * Safari and Chrome Android without third-party cookies).
 *   - dev:        this proxy forwards /api to the local backend
 *   - production: vercel.json rewrites /api to the Render service
 */
export default defineConfig({
    plugins: [react(), tailwindcss()],
    server: {
        port: 5173,
        proxy: {
            "/api": {
                target: process.env.VITE_DEV_API_TARGET || "http://localhost:5000",
                changeOrigin: false,
            },
        },
    },
    build: {
        target: "es2020",
        sourcemap: false,
        rollupOptions: {
            output: {
                // Keep the storefront bundle small: charts and the admin panels
                // are split out and only fetched when an admin signs in.
                manualChunks(id) {
                    if (!id.includes("node_modules")) return undefined;
                    if (id.includes("recharts") || id.includes("d3-")) return "charts";
                    if (id.includes("framer-motion")) return "motion";
                    if (id.includes("react-router")) return "router";
                    if (id.includes("react-dom") || id.includes("/react/")) return "react";
                    return "vendor";
                },
            },
        },
    },
});
