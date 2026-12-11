# Street Style India

An online streetwear store: a React storefront, an Express + MongoDB API, two
admin areas (store admin and stock panel), Cloudinary images and Razorpay or
Cash on Delivery payments.

```
backend/     Express 5 + Mongoose 9 API            → Render
frontend/    React 19 + Vite + Tailwind CSS 4      → Vercel
docs/        Audit, security checklist, test plan
```

- **Storefront** — home, shop, product detail, cart, checkout, orders, wishlist.
- **Store admin** (`/admin`) — dashboard, products, orders, customers, reviews,
  home sections. Signed in with an admin email and password.
- **Stock panel** (`/admin-main`) — stock in/out, counter sales, expenses,
  employees. Signed in with a username and a 6-digit PIN.

---

## 1. Run it on your machine

You need **Node 20–23** (22 is what production runs) and a **MongoDB** you can
reach — either a local install or a MongoDB Atlas cluster.

### Backend

```bash
cd backend
cp .env.example .env     # then fill it in, see the table below
npm install
npm run seed -- --with-demo-customer --admin-email=you@example.com --admin-password='YourPass123'
npm run seed:stock -- --username=stockadmin --name="Stock Admin"
npm run dev              # http://localhost:5000
```

`npm run seed` creates sample products, the default home page sections and one
admin. `npm run seed:stock` creates one stock-panel user and prints its PIN
once — write it down. Add `--destroy` to `npm run seed` to wipe the catalogue
first.

Check it is alive: <http://localhost:5000/api/health>

### Frontend

```bash
cd frontend
cp .env.example .env     # no secrets live here
npm install
npm run dev              # http://localhost:5173
```

In development Vite proxies `/api` to `http://localhost:5000`. Point it
somewhere else with `VITE_DEV_API_TARGET`.

### Tests

```bash
cd backend
npm test                 # signup, login, cart, COD checkout, status moves, offline sale
```

The suite uses an in-memory MongoDB when one can be downloaded, otherwise a
local `mongod`, otherwise `TEST_MONGO_URI`. `docs/TEST-PLAN.md` has the manual
checklist for the parts a script cannot cover (Razorpay test mode, real phones).

---

## 2. Environment variables

### `backend/.env` (Render → Environment)

| Name | Needed | What it is |
| --- | --- | --- |
| `MONGO_URI` | yes | MongoDB connection string, including the database name. `MONGODB_URI` also works. |
| `JWT_SECRET` | yes | At least 16 characters. `openssl rand -base64 48`. |
| `JWT_REFRESH_SECRET` | recommended | Separate secret for refresh tokens. |
| `CORS_ORIGINS` | yes in production | Comma-separated browser origins allowed to call the API, e.g. `https://streetstyleindia.vercel.app`. An entry may use `*` for one host label to cover preview deploys: `https://streetstyleindia-*.vercel.app`. Leave it unset and every browser request is refused. |
| `NODE_ENV` | yes in production | `production` turns on secure cookies. |
| `PORT` | no | Defaults to 5000. Render sets it for you. |
| `TRUST_PROXY` | yes on Render | `true`, so rate limits see the real client IP. |
| `ACCESS_TOKEN_TTL` | no | Default `15m`. |
| `REFRESH_TOKEN_TTL_DAYS` | no | Default `30`. |
| `STOCK_ADMIN_TOKEN_TTL` | no | Default `8h`. |
| `CLOUDINARY_CLOUD_NAME` | for uploads | From your Cloudinary dashboard. |
| `CLOUDINARY_API_KEY` | for uploads | From your Cloudinary dashboard. |
| `CLOUDINARY_API_SECRET` | for uploads | **Secret.** Only the backend ever sees it. |
| `CLOUDINARY_FOLDER` | no | Default `street-style-india`. |
| `RAZORPAY_KEY_ID` | for online payments | `rzp_test_…` or `rzp_live_…`. |
| `RAZORPAY_KEY_SECRET` | for online payments | **Secret.** |
| `RAZORPAY_WEBHOOK_SECRET` | for online payments | Set when you create the webhook. |
| `FREE_SHIPPING_THRESHOLD` | no | Rupees. Default `999`. |
| `SHIPPING_FEE` | no | Rupees. Default `79`. |
| `COD_FEE` | no | Rupees. Default `0`. |

Without Cloudinary keys the admin upload button is disabled but everything else
works. Without Razorpay keys the store runs on Cash on Delivery only.

### `frontend/.env` (Vercel → Environment Variables)

No secrets belong here — anything with `VITE_` is visible in the browser.

| Name | Needed | What it is |
| --- | --- | --- |
| `VITE_CLOUDINARY_CLOUD_NAME` | no | Lets images be resized on the fly. |
| `VITE_SUPPORT_EMAIL` | no | Shown on the contact page. |
| `VITE_SUPPORT_PHONE` | no | Shown on the contact page. |
| `VITE_DEV_API_TARGET` | local only | Where `npm run dev` proxies `/api`. |

---

## 3. Deploy

### MongoDB Atlas

1. Create a cluster (the free M0 tier is enough to start).
2. **Database Access** — add a user with a strong password.
3. **Network Access** — add `0.0.0.0/0`, because Render's outbound IPs change
   on the free plan.
4. Copy the SRV string and add the database name:
   `mongodb+srv://user:pass@cluster.mongodb.net/street-style-india?retryWrites=true&w=majority`
5. If the cluster was paused, resume it — a paused cluster looks exactly like
   a wrong password to the API.

### Render (API)

`render.yaml` in the repo root describes the service: **New → Blueprint**, pick
this repository, and Render asks for each secret once.

Doing it by hand instead:

- Root directory `backend`
- Build command `npm ci --omit=dev`
- Start command `npm start`
- Health check path `/api/health`
- `NODE_VERSION` = `22.14.0`
- Add every variable from the backend table above

### Vercel (storefront)

- Root directory `frontend`
- Build command `npm run build`, output `dist`
- `frontend/vercel.json` already rewrites `/api/*` to the Render service, so
  the browser sees the API on the same domain as the site. **If your API URL
  changes, change it in `vercel.json`.** Same-origin is what keeps the login
  cookie working on iPhone and Android — see `docs/SECURITY.md`.
- Add `CORS_ORIGINS` on Render with your Vercel URLs. Previews get a new host
  per build, so cover them with a pattern rather than a list:
  `https://your-site.vercel.app,https://your-site-*.vercel.app`. Without this
  the API answers curl but refuses the browser, and every sign-in fails.

### After the first deploy

The live database starts empty. Fill it from your own machine — the connection
string never has to leave your computer:

```bash
cd backend
cp .env.atlas.example .env.atlas     # git-ignored
# put your Atlas MONGO_URI and the passwords from CREDENTIALS.local.md in it
npm run seed:atlas                   # products, home sections, admin, demo shoppers, demo orders
npm run seed:atlas:stock             # stock-panel account and the five departments
```

`npm run seed:atlas` loads `.env.atlas` with Node's own `--env-file`, so nothing
is typed on the command line and nothing lands in your shell history. Both
seeders also accept flags (`--admin-password=…`) if you prefer them, and every
`SEED_*` variable in the file maps to the flag of the same name.

Leave out `--with-demo-orders` (edit the script) if you want a clean store with
no example orders or reviews.

Then open `/admin` with the admin email, and `/admin-main` with the username and
the PIN.

---

## 4. Admin users

| Task | Command |
| --- | --- |
| Create or update the admin | `node seeder.js --admin-email=… --admin-password=…` |
| Seed only the catalogue | `node seeder.js --products-only` |
| Wipe and reseed | `node seeder.js --destroy` then `node seeder.js` |
| Create a stock-panel user | `node seedStockAdmin.js --username=… --name="…"` |
| Reset a stock PIN | `node seedStockAdmin.js --username=… --reset-pin` |

A second admin can also be made from **Admin → Customers → Make admin**.

## 5. Rotating secrets

Everything in `.env` is ignored by git, and only `.env.example` files are
tracked. If a secret was ever committed, treat it as public and replace it —
`docs/SECURITY.md` lists exactly which keys to rotate and where.

## 6. Where things live

| Path | What |
| --- | --- |
| `backend/app.js` | Express app: security middleware, routes, error handling |
| `backend/config/env.js` | Validates every environment variable at boot |
| `backend/models/` | Mongoose schemas |
| `backend/controllers/` | Request handlers |
| `backend/validators/` | zod schemas for every input |
| `backend/utils/pricing.js` | Server-side prices — browser totals are ignored |
| `frontend/src/lib/api.js` | One axios client, cookies, silent refresh |
| `frontend/src/context/` | Toast, auth, cart and wishlist state |
| `frontend/src/pages/admin/` | Store admin |
| `frontend/src/pages/admin-main/` | Stock panel |
| `docs/PHASE1-AUDIT.md` | What was wrong with the old build |
| `docs/SECURITY.md` | Security checklist and key rotation |
| `docs/TEST-PLAN.md` | Automated and manual test checklist |
