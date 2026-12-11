# Test plan

Two layers: a script that runs on every change, and a short manual pass on a
real phone and a desktop before each release.

## 1. Automated

```bash
cd backend
npm test
```

`backend/tests/api.test.js` (node:test + supertest) covers, in one run:

| # | Check | Result on 2026-12-11 |
| --- | --- | --- |
| 1 | Signup creates the account and the session cookie works | pass |
| 2 | A weak password is refused | pass |
| 3 | Login works, a wrong password gives 401 | pass |
| 4 | An admin creates a product and it appears on the storefront at once | pass |
| 5 | A signed-in customer cannot create a product (403) | pass |
| 6 | Add to cart, priced from the database | pass |
| 7 | More than the stock on hand is refused | pass |
| 8 | COD checkout: total computed on the server, a browser-sent total ignored | pass |
| 9 | Stock falls by the quantity ordered and the cart empties | pass |
| 10 | The order shows in My Orders | pass |
| 11 | One customer cannot open another customer's order (403) | pass |
| 12 | An illegal status jump (Placed → Delivered) is refused | pass |
| 13 | Placed → Packed works and the customer sees it at once | pass |
| 14 | An online payment is refused while Razorpay is not configured | pass |
| 15 | A stock-panel offline sale reduces the stock | pass |
| 16 | A customer cookie cannot open the stock panel (401) | pass |
| 17 | `/api/health` answers | pass |

`backend/tests/smoke.mjs` is a second, wider script that runs against a server
already listening (48 checks, including reviews, the home sections and the
stock reports):

```bash
npm run dev          # in one terminal
node tests/smoke.mjs # in another
```

Last run: **48 pass, 0 fail**.

## 2. Manual checklist

Run through this on a phone (Chrome on Android and Safari on iPhone) and on a
desktop browser. Tick each line.

### Customer

| # | Step | Phone | Desktop |
| --- | --- | --- | --- |
| 1 | Home page loads, hero and sections look right | ☐ | ☐ |
| 2 | Bottom nav and slide-in menu work | ☐ | n/a |
| 3 | Search finds a product | ☐ | ☐ |
| 4 | Shop filters by category, size, colour and price; sorting works | ☐ | ☐ |
| 5 | Product page: swipe the gallery, zoom, open the size chart | ☐ | ☐ |
| 6 | A sold-out size cannot be picked | ☐ | ☐ |
| 7 | Add to cart from the sticky bar; the cart drawer opens | ☐ | ☐ |
| 8 | Add to the cart while signed out, then sign in — the items are still there | ☐ | ☐ |
| 9 | Signup, logout, login, forgot password, reset password | ☐ | ☐ |
| 10 | Checkout: add an address, pick COD, place the order | ☐ | ☐ |
| 11 | Checkout with Razorpay **test** keys and card `4111 1111 1111 1111` | ☐ | ☐ |
| 12 | Order confirmation shows, the cart is empty | ☐ | ☐ |
| 13 | My Orders lists it; the order page shows the status timeline | ☐ | ☐ |
| 14 | Print invoice opens a readable invoice | ☐ | ☐ |
| 15 | Wishlist: save a product, see it on the wishlist page | ☐ | ☐ |
| 16 | Leave a review only after delivery; it shows as verified | ☐ | ☐ |
| 17 | Info pages (About, Contact, FAQ, Shipping, Returns, Blog) and 404 | ☐ | ☐ |
| 18 | Stay signed in after closing and reopening the browser | ☐ | ☐ |

### Store admin (`/admin`)

| # | Step | Phone | Desktop |
| --- | --- | --- | --- |
| 19 | Sign in as the admin; a customer account cannot open `/admin` | ☐ | ☐ |
| 20 | Dashboard numbers and charts load | ☐ | ☐ |
| 21 | Create a product with images; it appears on the storefront at once | ☐ | ☐ |
| 22 | Hide a product; it disappears from the storefront at once | ☐ | ☐ |
| 23 | Reorder the images by dragging; the cover changes | ☐ | ☐ |
| 24 | Bulk publish / hide / delete | ☐ | ☐ |
| 25 | Orders: filter by status and date, open one, move it on a step | ☐ | ☐ |
| 26 | The customer sees the new status in My Orders right away | ☐ | ☐ |
| 27 | Answer a cancellation request | ☐ | ☐ |
| 28 | Customers: block / unblock, make admin | ☐ | ☐ |
| 29 | Reviews: hide and publish one | ☐ | ☐ |
| 30 | Home sections: edit a banner, reorder, hide — the home page follows | ☐ | ☐ |

### Stock panel (`/admin-main`)

| # | Step | Phone | Desktop |
| --- | --- | --- | --- |
| 31 | Sign in with username and PIN; a wrong PIN is refused | ☐ | ☐ |
| 32 | Dashboard: sales, stock value, expenses, profit | ☐ | ☐ |
| 33 | Stock in on one size; the storefront count rises | ☐ | ☐ |
| 34 | Record a counter sale; the storefront count falls | ☐ | ☐ |
| 35 | Stock history shows both movements with who did them | ☐ | ☐ |
| 36 | Remove a sale; the stock goes back | ☐ | ☐ |
| 37 | Add an expense and an employee; the dashboard follows | ☐ | ☐ |
| 38 | A customer session cannot open the stock panel | ☐ | ☐ |

### Deployment

| # | Step | Done |
| --- | --- | --- |
| 39 | `https://<api>/api/health` returns `"db":"connected"` | ☐ |
| 40 | The storefront on Vercel talks to `/api` with no CORS error in the console | ☐ |
| 41 | Login works on a real phone on mobile data (not just Wi-Fi) | ☐ |
| 42 | A Razorpay test payment reaches the webhook and marks the order paid | ☐ |
| 43 | Lighthouse mobile: performance, accessibility, best practices, SEO ≥ 90 | ☐ |
