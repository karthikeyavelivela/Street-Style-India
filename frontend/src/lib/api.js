import axios from "axios";

/**
 * Single API client.
 *
 * baseURL is the relative path "/api" on purpose: in dev Vite proxies it to the
 * backend, in production Vercel rewrites it to Render. The browser therefore
 * only ever sees one origin, so the session cookie is first-party and works on
 * iOS Safari and Chrome Android without any third-party-cookie permission.
 */
const api = axios.create({
    baseURL: "/api",
    withCredentials: true,
    timeout: 25000,
    headers: { "Content-Type": "application/json" },
});

/** Turns any axios failure into a sentence we can show a customer. */
export const errorMessage = (error, fallback = "Something went wrong. Please try again.") => {
    if (error?.response?.data?.details?.length) return error.response.data.details[0].message;
    if (error?.response?.data?.message) return error.response.data.message;
    if (error?.code === "ECONNABORTED") return "That took too long. Check your connection and try again.";
    if (!error?.response) return "We could not reach the server. Check your internet connection.";
    return fallback;
};

export const fieldErrors = (error) => {
    const details = error?.response?.data?.details;
    if (!Array.isArray(details)) return {};
    return details.reduce((acc, d) => ({ ...acc, [d.field]: d.message }), {});
};

/* --------------------------------------------------------------------------
   A single silent refresh on 401, then one retry. Several requests failing at
   once share the same refresh call instead of each firing their own.
   -------------------------------------------------------------------------- */
let refreshing = null;
const SKIP_REFRESH = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout", "/auth/me"];

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const config = error.config || {};
        const status = error.response?.status;
        const url = config.url || "";

        if (status !== 401 || config.__retried || SKIP_REFRESH.some((p) => url.startsWith(p))) {
            return Promise.reject(error);
        }

        try {
            refreshing = refreshing || api.post("/auth/refresh");
            await refreshing;
        } catch {
            return Promise.reject(error);
        } finally {
            refreshing = null;
        }

        config.__retried = true;
        return api(config);
    }
);

export default api;
