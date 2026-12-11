# Phase 1 — Audit & Plan (read-only)

Branch: `rebuild-2026`. Nothing changed in this phase.

## 1. What exists today

### Backend (`backend/`, Node + Express 4 + Mongoose 8, ESM)

| Area | Routes | Notes |
|---|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT /api/auth/profile` | No logout, no forgot/reset password, no refresh |
| Products | `GET /api/products`, `GET /api/products/meta`, `GET /api/products/:id`, `POST/PUT/DELETE /api/products/:id` (admin) | No pagination, no real sort (sort param ignored — always `createdAt desc`) |
| Cart | `GET/POST/DELETE /api/cart`, `PUT/DELETE /api/cart/:itemId` | DB-backed, but no guest-cart merge |
| Orders | `POST /api/orders`, `GET /api/orders/my`, `GET /api/orders/:id`, `GET /api/orders` (admin), `PUT /api/orders/:id/status`, `PUT /api/orders/:id/payment`, `POST /api/orders/:id/cancel-request`, `PUT /api/orders/:id/cancel-response` | **Total comes from the browser.** No Razorpay |
| Reviews | `GET /api/reviews`, `POST /api/reviews`, `PUT/DELETE /api/reviews/:id` (admin) | Anyone logged in can review anything — no purchase check |
| Admin | `GET /api/admin/dashboard`, `GET /api/admin/users`, sections CRUD + reorder | No order list here (uses `/api/orders`) |
| Sections (public) | `GET /api/sections` | |
| Stock Admin | `POST /api/admin-main/auth` (6-digit PIN), dashboard, products, stock, employees, departments, expenses, sales, search | Single shared PIN, no per-user accounts |
| Test | `GET /api/test/test-stock-admin`, `GET /api/test-cart` | Leaks whether a stock admin exists — must be removed |
| Health | **missing** | |

Models: `User`, `Product`, `Cart`, `Order`, `Review`, `HomePageSection`, `StockAdmin`, `Employee`, `Department`, `Expense`, `OfflineSale`.

### Frontend (`frontend/`, React 19 + Vite 7 + Tailwind 4 + react-router 7)

Client pages: Home, Shop, ProductDetails, Cart, Checkout, Login, Register, Profile (profile + orders + addresses tabs), OrderDetails, About, Contact, Blog, Returns, FAQ, Shipping.
Admin (`/admin/*`): Dashboard, Products, Orders, Users, Reviews, Sections.
Stock Admin (`/admin-main/*`): Dashboard, Products/Stock, Sales, Expenses, Employees.

**Missing pages:** Wishlist (model field exists, no UI, no API), Forgot/Reset password (Login links to `/forgot-password` → 404), order status timeline, My Orders as its own page.

## 2. Why the Render deploy fails

Checked `https://street-style-india-1.onrender.com/api/products` → **no response at all after 60s** (not a cold start; a sleeping free service answers or 502s). The service is suspended/deleted.

Root causes found in the code, all of which must be fixed before a redeploy works:

1. **Wrong env var name.** `config/db.js` reads `process.env.MONGO_URI`. Every doc in the repo (`DEPLOYMENT_FIX.md`) tells you to set `MONGODB_URI`. With `MONGODB_URI` set, `mongoose.connect(undefined)` throws and `process.exit(1)` kills the server → Render marks the deploy failed. **This alone explains the outage.**
2. **DB failure = process death.** `connectDB()` exits the process on any connection error, so one Atlas hiccup takes the whole service down permanently until a manual redeploy.
3. **No `render.yaml`, no Node version pin.** `package.json` has no `engines`. Render picks its default Node; nothing guarantees a Node that supports top-level `await` (used in `backend/data/users.js`).
4. **MongoDB Atlas.** Free M0 clusters are paused after 60 days idle, and Render's egress IPs must be allowed. Needs checking on your account (see "What I need from you").
5. **No health check path**, so Render cannot tell a live service from a dead one.
6. `app.use('/uploads', express.static('uploads'))` points at a folder that does not exist and would not survive a Render restart anyway (ephemeral disk).

## 3. Why login fails on mobile (and everywhere)

**`frontend/src/context/AuthContext.jsx` line 13 hardcodes the API URL:**

```js
const API_URL = 'https://street-style-india-1.onrender.com/api/auth';
```

It ignores `VITE_API_URL` and `api.js` entirely. So login and register always talk to the dead Render service — on phone, on desktop, and in local dev. Everything *else* in the app uses `utils/api.js` and so does respect the env var. That mismatch is why "some things load but login never works".

Secondary mobile issues:
- Token in `localStorage`. iOS Safari in Private mode / "Prevent cross-site tracking" and aggressive storage eviction can drop it, so the user silently appears logged out.
- CORS `origin: '*'` **with** `credentials: true` is an invalid combination — browsers reject credentialed responses with a wildcard origin. Harmless today (no cookies used) but it will break the moment cookies are introduced.
- No mixed-content problem found (both sides https), and no cookies in use today.

## 4. Security problems

Your five, confirmed:

1. `frontend/.env` and `frontend/.env.production` are committed. Root `.gitignore` actively force-includes them (`!frontend/.env`). They hold the Cloudinary cloud name + unsigned preset.
2. JWT in `localStorage`, 30-day expiry, no refresh, no revocation. XSS = full account takeover for a month.
3. `cors({ origin: process.env.FRONTEND_URL || '*', credentials: true })` → wildcard whenever `FRONTEND_URL` is unset.
4. Unsigned Cloudinary preset `admin_uploads` used from the browser. Anyone who reads your JS can upload anything to your Cloudinary account and burn your quota.
5. No helmet, no rate limiting, no mongo-sanitize, almost no validation.

Found on top of those:

6. **Order totals are trusted from the browser.** `createOrder` saves `req.body.totalAmount` and `req.body.items[].price` as-is. A customer can buy a ₹2,499 hoodie for ₹1 with one devtools edit. This is the worst bug in the repo.
7. **Razorpay is not implemented at all.** The npm package is installed and never imported. Checkout shows "Razorpay Secure Payment" and then disables the button ("Coming Soon"). No signature verification, no webhook. Only COD works.
8. **Stock Admin auth is a single shared 6-digit PIN** with no rate limit — 10⁶ guesses, brute-forceable in minutes. The JWT it issues lasts 30 days.
9. **Stock Admin and Admin share one `JWT_SECRET`** and the stock-admin token is distinguished only by a `type` claim. No role check on the `User` side verifies `isBlocked` — a blocked user keeps full access until their token expires.
10. **IDOR in reviews:** `PUT/DELETE /api/reviews/:id` is admin-only (fine), but `POST /api/reviews` lets any logged-in user review any product with any rating, repeatedly. No purchase verification, no one-review-per-user.
11. **`GET /api/orders/:id` dereferences `order.userId._id`** — crashes with a 500 if the referenced user was deleted.
12. **Saved addresses live in `localStorage`** (`Profile.jsx`), not the DB. `User.address` is a single flat object; there is no `addresses` array, so `GET /auth/profile` never returns what the UI asks for. Addresses vanish on another device or when storage is cleared.
13. **`updateProfile` lets a user change their own email with no uniqueness or verification check** → duplicate-key 500 or account hijack of an unregistered address.
14. **`dangerouslySetInnerHTML`** on admin-controlled section `content` in `Home.jsx` — stored XSS if an admin account is compromised.
15. **Error bodies leak stack traces** when `NODE_ENV=development`, and `res.status(500).json({ message: error.message })` leaks Mongo internals everywhere else.
16. **`/api/test/*` routes are public** and report backend state.
17. `authMiddleware.protect` can call `next()` and then still attempt a second response (`res.status(401)`) on a thrown error path → "headers already sent" crashes.
18. No `isBlocked` enforcement, no account lockout, no password strength rule (`123456` is the seeded password), no HTTPS redirect, no request size cap.

**Keys to rotate (do this before we deploy anything):**
- `JWT_SECRET` — new random 64-byte value (invalidates every existing token, which is what we want).
- Cloudinary **API secret** + delete the unsigned `admin_uploads` preset.
- MongoDB Atlas DB user password.
- Razorpay key secret (and set up a webhook secret).
- The Stock Admin PIN (currently seeded as `123456`).

## 5. Performance / UX problems

- `frontend/public/petzu-lanunch.mp4` is **8.2 MB**, served from the Vercel bundle on the home page. That alone fails a mobile Lighthouse run.
- No code splitting: one bundle contains the storefront *and* both admin panels *and* recharts.
- No lazy images, no Cloudinary `f_auto/q_auto`, no `srcset`.
- `ProductCard` loads two full-size images per card for a hover swap.
- `Loading.jsx` gates the entire app behind a fake splash screen before any route renders.
- Admin `getDashboardStats` loads **every order and product into memory** and loops 6× over months with a separate query each — fine at 50 orders, dead at 50,000. Needs aggregation.
- `cartController.getCart` does an N+1 query per cart item (and already populates, then refetches).
- Favicon href in `index.html` is malformed: `/https://res.cloudinary.com/...`.
- Fonts loaded are BBH Bartle / Raleway / Satisfy — **Inter is never loaded** despite `font-family: 'Inter'` in CSS, so the site falls back to a system sans.
- No pagination anywhere; Shop fetches all products.
- No SEO tags, no Open Graph, no `robots.txt`, no sitemap.
- No tests, no CI, no `.env.example` for the backend.

## 6. Plan

- **Phase 2 — Backend works end to end.** Fix `MONGO_URI`/`MONGODB_URI`, retrying DB connect, `engines`, `/api/health`. Add refresh/reset-password, DB-backed addresses + wishlist, guest-cart merge, pagination/sort/filter, server-side pricing, real Razorpay (order → verify signature → webhook), per-variant stock decrement in a transaction, purchase-verified reviews, video-reels section type, cache-control so admin edits show instantly. Rewrite both seeders with CLI flags.
- **Phase 3 — Security.** Untrack env files, httpOnly cookie auth (access + refresh) via a **Vercel rewrite proxy** so cookies stay same-site (explained in the phase-3 writeup), strict CORS allowlist, helmet, rate limits, mongo-sanitize, zod on every input, server role checks, IDOR fixes, signed Cloudinary uploads, `npm audit`.
- **Phase 4 — Client UI rebuild**, mobile-first at 360px, your colours only.
- **Phase 5 — Both admin panels remastered.**
- **Phase 6 — Tests, manual pass/fail checklist, `render.yaml` + `vercel.json`, README, delete the old deployment docs.**

## 7. What I need from you (MongoDB and friends)

I cannot reach your accounts, so for me to actually run and verify things I need:

1. **A MongoDB connection string.** Either
   - your existing Atlas one (`mongodb+srv://user:pass@cluster.../streetstyle`) — check in Atlas that the cluster is **not paused** and that Network Access allows `0.0.0.0/0` (Render has no static IP on the free plan); or
   - say the word and I will run everything locally against a throwaway local MongoDB and you plug your real string in later.
2. Cloudinary **cloud name + API key + API secret** (for signed uploads — the API secret stays on the backend only).
3. Razorpay **test** key id + key secret (test mode is enough for Phase 2/6).
4. Whether the Vercel frontend URL `street-style-india.vercel.app` (or whatever it is) is still live, and whether you want to keep the Render service name or create a new one.

Send these as `.env` values and I will keep them out of git.
