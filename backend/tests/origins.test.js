/**
 * Which browser origins the API accepts. This is the check that was missing
 * when a blank CORS_ORIGINS on the live service refused every sign-in.
 */
import { describe, it, before } from "node:test";
import assert from "node:assert/strict";

let originAllowed;

before(async () => {
    process.env.NODE_ENV = "production";
    process.env.JWT_SECRET = "test-only-secret-value-32-characters";
    process.env.MONGO_URI = "mongodb://127.0.0.1:27017/street-style-india-test";
    process.env.CORS_ORIGINS =
        "https://street-style-india.vercel.app, https://street-style-india-*.vercel.app/ ";
    ({ originAllowed } = await import("../config/origins.js"));
});

describe("allowed origins", () => {
    it("allows the exact production origin", () => {
        assert.equal(originAllowed("https://street-style-india.vercel.app"), true);
    });

    it("allows a Vercel preview host through the pattern", () => {
        assert.equal(originAllowed("https://street-style-india-abc123-karthik.vercel.app"), true);
        assert.equal(originAllowed("https://street-style-india-git-main-karthik.vercel.app"), true);
    });

    it("refuses another site on the same suffix", () => {
        assert.equal(originAllowed("https://evil.vercel.app"), false);
        assert.equal(originAllowed("https://street-style-india-evil.attacker.app"), false);
    });

    it("does not let a wildcard cross a dot", () => {
        assert.equal(originAllowed("https://street-style-india-a.b.vercel.app"), false);
    });

    it("refuses a lookalike suffix", () => {
        assert.equal(originAllowed("https://street-style-india.vercel.app.evil.com"), false);
    });

    it("refuses plain http for an https entry", () => {
        assert.equal(originAllowed("http://street-style-india.vercel.app"), false);
    });

    it("ignores a trailing slash and casing on both sides", () => {
        assert.equal(originAllowed("https://Street-Style-India.vercel.app/"), true);
    });

    it("refuses localhost in production", () => {
        assert.equal(originAllowed("http://localhost:5173"), false);
    });

    it("allows a request with no Origin header (same-origin or webhook)", () => {
        assert.equal(originAllowed(undefined), true);
        assert.equal(originAllowed(""), true);
    });
});
