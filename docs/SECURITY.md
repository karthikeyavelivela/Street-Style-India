# Phase 3 — Security checklist

Every box below is done in code on branch `rebuild-2026` unless it says **action for you**.

## 1. Secrets out of git

- [x] Root `.gitignore` rewritten: all `.env` and `.env.*` ignored, only `*.env.example` tracked. The old `!frontend/.env` force-include is gone.
- [x] `frontend/.env` and `frontend/.env.production` removed from git tracking (`git rm --cached`). The files stay on your disk; git stops following them.
- [x] `backend/.env.example` added with every variable documented and no real values.
- [x] Frontend no longer needs *any* secret: the API is reached through a same-origin `/api` path, and Cloudinary uploads are signed by the backend.

### Keys you must rotate — action for you

Anything that was ever in a committed file, or in the old code, must be treated as public. **Git history still contains the old values even after the untracking commit.**

| What | Where | Why |
|---|---|---|
| `JWT_SECRET` | Render env | Old tokens were 30-day and unrevokable. A new secret invalidates all of them. Generate: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_REFRESH_SECRET` | Render env | New variable; generate a **different** random value |
| Cloudinary **API secret** | Cloudinary → Settings → Access Keys | Needed for signed uploads; never shipped to the browser |
| Cloudinary unsigned preset `admin_uploads` | Cloudinary → Settings → Upload | **Delete it.** While it exists anyone can upload to your account |
| MongoDB Atlas DB user password | Atlas → Database Access | The URI was in deployment docs and may be in history |
| Razorpay key secret | Razorpay dashboard | Required for payment verification |
| Razorpay webhook secret | Razorpay → Webhooks | New: create the webhook and copy its secret |
| Stock admin PIN | `npm run seed:stock -- --username=... --reset-pin` | The old one was `123456`, hardcoded in the seeder |

If you want the old values gone from history too, that needs a history rewrite (`git filter-repo`) and a force-push. Say the word and I will prepare it — rotating the keys is the part that actually protects you.

## 2. Authentication

- [x] JWT moved out of `localStorage` into **httpOnly, `SameSite=Lax`, `Secure` in production** cookies. JavaScript — and therefore any XSS — can no longer read a session.
- [x] Short-lived access token (15 min, cookie `ssi_at`) + refresh token (30 days, cookie `ssi_rt`). `POST /api/auth/refresh` rotates the access cookie.
- [x] `tokenVersion` on the user: changing a password, resetting it, or blocking an account invalidates every existing refresh token immediately.
- [x] Password rules enforced on the server (8+ chars, a letter and a number). `123456` is no longer accepted anywhere.
- [x] Login failures return one message for "no such email" and "wrong password", so accounts cannot be enumerated.
- [x] Password reset uses a random 32-byte token, stored only as a SHA-256 hash, valid 30 minutes, single use.
- [x] `/api/auth/forgot-password` answers identically whether or not the email exists.
- [x] Stock admin: per-user `username` + 6-digit PIN (bcrypt), **5 wrong PINs locks the account for 15 minutes**, session is 8 hours (was 30 days).
- [x] Stock-admin tokens are a distinct `kind` and live in their own cookie, so a customer cookie cannot open the stock panel (verified in the smoke test).

### Why cookies via a Vercel rewrite, and not cross-site cookies

Two options existed:

1. **Cross-site cookies** — frontend on `*.vercel.app`, backend on `*.onrender.com`, cookies set with `SameSite=None; Secure`.
2. **Same-origin proxy** — Vercel rewrites `/api/*` through to Render, so the browser only ever sees one origin.

**We use option 2.** `SameSite=None` cookies are third-party cookies. Safari's ITP on iPhone blocks or caps them, Chrome on Android is phasing them out, and any "block third-party cookies" setting kills the login — on exactly the phones your customers use. That is also the class of problem your old build hit. With the rewrite, the browser sees `https://your-site.vercel.app/api/...`, cookies are first-party `SameSite=Lax`, and nothing special is needed on mobile. It also means the backend URL never appears in client code.

`vercel.json` carries the rewrite; `vite.config.js` does the same thing locally with a dev proxy. If you ever move the API to `api.streetstyleindia.in` you can switch to `COOKIE_DOMAIN=.streetstyleindia.in` instead.

## 3. Transport, CORS and headers

- [x] `helmet()` on every response (HSTS, `X-Content-Type-Options`, frame denial, strict referrer policy).
- [x] CORS reads an **allowlist** from `CORS_ORIGINS`. No wildcard, ever. `credentials: true` is now valid because the origin is explicit.
- [x] Requests with no `Origin` (same-origin via the rewrite, Razorpay's webhook) are allowed; a wrong `Origin` on any write is rejected with 403 — a server-side CSRF backstop on top of `SameSite=Lax`.
- [x] `trust proxy` set, so rate limiting and `Secure` cookies work behind Render's load balancer.
- [x] JSON and form bodies capped at 1 MB.

## 4. Rate limiting

| Routes | Limit |
|---|---|
| everything under `/api` | 300 requests / minute / IP |
| login, signup, forgot-password, reset-password | 10 / 15 min, keyed on IP **and** the email being tried |
| stock-admin PIN | 5 / 15 min (plus the per-account lockout) |
| order creation | 60 / minute |

## 5. Input validation

- [x] **zod** on body, query and params of every route that takes input. The parsed object replaces the raw one, so a controller can never see a field nobody declared.
- [x] Errors come back as `{ message, details: [{ field, message }] }` so the UI can highlight the right box.
- [x] Mongo operator injection stripped: any key starting with `$` or containing `.` is deleted from body, query and params before it reaches a controller (`middleware/sanitize.js` — written in-house because `express-mongo-sanitize` cannot mutate Express 5's lazy `req.query`).
- [x] Every user-supplied string that reaches a regex is escaped first, so `.*` in a search box cannot cause a catastrophic scan.
- [x] `dangerouslySetInnerHTML` removed from the home page: admin "custom" sections render as text, so a compromised admin cannot inject script into the storefront.

## 6. Authorisation (server-side, every time)

- [x] `protect` → `requireAdmin` on all of `/api/admin/*` (applied with `router.use`, so a new route cannot be added without it), on product/section writes and on order status changes.
- [x] `protectStockAdmin` on all of `/api/admin-main/*` except the login route.
- [x] Blocked users are rejected on **every** request, not just at login.
- [x] IDOR closed:
  - `GET /api/orders/:id` — owner or admin only; no longer crashes when the buyer's account is gone.
  - `GET /api/orders/my` — scoped to `req.user._id`; a user id can never be passed in.
  - addresses and wishlist live on the authenticated user document; there is no route that takes someone else's user id.
  - reviews: edit/delete is owner-or-admin; only an admin can set `status` (publish/hide).
  - `includeInactive=true` on the product list is ignored unless the caller is an admin.
- [x] An admin cannot remove their own admin role (no accidental lockout).

## 7. Money

- [x] **Order totals are computed on the server** (`utils/pricing.js`) from the product documents: unit price, discount, line totals, shipping (free over ₹999), COD fee. The create-order schema has no price or total field at all, so a browser cannot send one. Verified: the smoke test posts `totalAmount: 1` and the saved order is ₹1618.
- [x] Stock is checked against the exact colour+size variant before an order is accepted.
- [x] Stock is decremented with a **conditional atomic update per line** (`$inc` with `arrayFilters`, guarded by `stock: { $gte: quantity }`), so two customers cannot both buy the last piece. If a later line fails, earlier lines are rolled back. This works on a standalone MongoDB as well as Atlas — no replica-set transaction required.
- [x] Cancelled and returned orders put stock back, once (`stockRestored` flag).
- [x] Razorpay: order created server-side for the server's own total; `POST /orders/:id/verify-payment` checks the HMAC of `order_id|payment_id` with `crypto.timingSafeEqual`. An unverified payment never marks an order paid and never moves stock.
- [x] Razorpay **webhook** at `POST /api/orders/razorpay-webhook`, verified against the raw request bytes, idempotent, handles `payment.captured`, `order.paid` and `payment.failed`. This is what saves an order when the customer closes the tab mid-payment.
- [x] Revenue figures exclude cancelled and returned orders.

## 8. Image uploads

- [x] Unsigned browser uploads are gone. `POST /api/admin/uploads/signature` (admin) and `POST /api/admin-main/uploads/signature` (stock admin) return a short-lived Cloudinary signature; the API secret never leaves the server.
- [x] Folder is forced server-side; the client cannot choose an arbitrary path.
- [x] Only `jpg/jpeg/png/webp/avif`, 5 MB maximum, enforced in the signature parameters so Cloudinary itself rejects anything else — not just the UI.

## 9. Error handling and information leaks

- [x] Central error handler. 5xx responses say "Something went wrong on our side"; the real error is logged server-side only. Stack traces are returned **only** outside production.
- [x] Mongo duplicate-key and cast errors are translated into plain-English 409/400 responses instead of leaking internals.
- [x] The public `/api/test/test-stock-admin` and `/api/test-cart` debug routes are deleted.
- [x] `GET /api/health` reports status, DB state and which integrations are configured — no secrets, no versions of anything sensitive.

## 10. Dependencies

- [x] `npm audit --omit=dev` on the backend: **0 vulnerabilities**. Upgrades to get there: Express 5.3, Mongoose 9.13, zod 4.6, helmet 9, express-rate-limit 8.7, bcryptjs 3, cloudinary 2.11, razorpay 2.9.8.
- [x] `engines.node: >=20 <24` pinned, and Render is pinned to Node 22 in `render.yaml`.
- [ ] Frontend audit is handled in Phase 4, where the dependencies are rebuilt anyway.

## 11. Still worth doing (not blocking)

- Transactional email for password resets (the reset link is currently logged server-side in production; outside production it is returned in the response so the flow is testable). Resend or Brevo both take about 20 lines.
- Two-factor for the admin account.
- `git filter-repo` to scrub old secrets from history (rotation covers the risk; this covers the embarrassment).
- Atlas IP allowlist narrowed once you are on a Render paid plan with static egress IPs.
