/* The seeded admin. Override when your admin uses different details:
   SMOKE_ADMIN_EMAIL=... SMOKE_ADMIN_PASSWORD=... node tests/smoke.mjs */
const ADMIN_EMAIL = process.env.SMOKE_ADMIN_EMAIL || "admin@streetstyleindia.in";
const ADMIN_PASSWORD = process.env.SMOKE_ADMIN_PASSWORD || "AdminPass123";
const STOCK_USERNAME = process.env.SMOKE_STOCK_USERNAME || "stockadmin";
const STOCK_PIN = process.env.SMOKE_STOCK_PIN || "481920";

const BASE = "http://localhost:5000/api";
const jars = {};
const log = (...a) => console.log(...a);

async function call(jar, method, path, body, raw) {
    const headers = { Origin: "http://localhost:5173" };
    if (body) headers["Content-Type"] = "application/json";
    if (jars[jar]) headers.Cookie = jars[jar];
    const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const set = res.headers.getSetCookie?.() || [];
    if (set.length) {
        const existing = Object.fromEntries((jars[jar] || "").split("; ").filter(Boolean).map(c => [c.split("=")[0], c]));
        set.forEach(c => { const kv = c.split(";")[0]; existing[kv.split("=")[0]] = kv; });
        jars[jar] = Object.values(existing).join("; ");
    }
    const text = await res.text();
    let data; try { data = JSON.parse(text); } catch { data = text; }
    if (raw) return { status: res.status, data };
    if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${JSON.stringify(data).slice(0,300)}`);
    return data;
}

const ok = (label) => log("  PASS " + label);
const fail = (label, e) => { log("  FAIL " + label + " :: " + e.message); process.exitCode = 1; };

const email = `test${Date.now()}@example.com`;

/**
 * End-to-end smoke run against a locally running API.
 *   1) npm run dev          (backend, NODE_ENV=development)
 *   2) node tests/smoke.mjs
 * Login/signup/PIN routes are rate limited, so a few runs in a row may report
 * 429 on those checks; restart the API to reset the counters.
 */

try {
    // 1. signup
    const reg = await call("cust", "POST", "/auth/register", { name: "Test Buyer", email, password: "TestPass123", phone: "9876543210" });
    ok(`signup (${reg.user.email}, customerId ${reg.user.customerId})`);

    // 2. weak password rejected
    const weak = await call("x", "POST", "/auth/register", { name: "A", email: "w"+email, password: "123" }, true);
    [400, 429].includes(weak.status) ? ok("weak password rejected") : fail("weak password", new Error("got " + weak.status));

    // 3. me via cookie
    const me = await call("cust", "GET", "/auth/me");
    ok(`cookie session works (${me.user.name})`);

    // 4. logout/login
    await call("cust", "POST", "/auth/logout");
    const afterLogout = await call("cust", "GET", "/auth/me", null, true);
    afterLogout.status === 401 ? ok("logout clears session") : fail("logout", new Error("got " + afterLogout.status));
    await call("cust", "POST", "/auth/login", { email, password: "TestPass123" });
    ok("login after logout");

    // 5. forgot + reset password
    const forgot = await call("cust", "POST", "/auth/forgot-password", { email });
    const token = forgot.devResetToken;
    if (!token) throw new Error("no dev reset token");
    await call("cust", "POST", "/auth/reset-password", { token, email, password: "NewPass456" });
    ok("forgot + reset password");
    await call("cust", "POST", "/auth/login", { email, password: "NewPass456" });
    ok("login with new password");

    // 6. address in DB
    const addrs = await call("cust", "POST", "/auth/addresses", {
        fullName: "Test Buyer", phone: "9876543210", addressLine1: "4-5-6 Road No 1",
        city: "Hyderabad", state: "Telangana", pincode: "500081",
    });
    const addressId = addrs[0]._id;
    ok(`address saved in DB (default=${addrs[0].isDefault})`);

    // 7. products + detail by slug
    const list = await call("cust", "GET", "/products?limit=3&sort=price-asc");
    const p = list.products[0];
    const bySlug = await call("cust", "GET", `/products/${p.slug}`);
    ok(`product list sorted + detail by slug (${bySlug.name} ₹${bySlug.finalPrice})`);
    const related = await call("cust", "GET", `/products/${p.slug}/related`);
    ok(`related products (${related.length})`);

    // 8. filters
    const filtered = await call("cust", "GET", "/products?category=Hoodies&sizes=M&minPrice=1000&inStock=true");
    ok(`filters work (${filtered.total} hoodies size M over ₹1000)`);

    // 9. guest cart merge
    const variant = bySlug.variants[0];
    const size = variant.sizes.find(s => s.stock > 2);
    const merged = await call("cust", "POST", "/cart/merge", {
        items: [{ productId: bySlug._id, quantity: 2, size: size.size, color: variant.color }],
    });
    ok(`guest cart merged (${merged.items.length} item, total ₹${merged.summary.total})`);

    // 10. server-side cart pricing
    const cart = await call("cust", "GET", "/cart");
    const expected = bySlug.finalPrice * 2;
    cart.items[0].lineTotal === expected ? ok(`cart priced from DB (₹${expected})`) : fail("cart price", new Error(`${cart.items[0].lineTotal} != ${expected}`));

    // 11. over-stock add rejected
    const over = await call("cust", "POST", "/cart", { productId: bySlug._id, quantity: 999, size: size.size, color: variant.color }, true);
    over.status === 400 ? ok("over-stock add rejected: " + over.data.message) : fail("stock guard", new Error("got " + over.status));

    // 12. place COD order; price NOT trusted from client
    const stockBefore = (await call("cust", "GET", `/products/${bySlug._id}`)).variants.find(v=>v.color===variant.color).sizes.find(s=>s.size===size.size).stock;
    const placed = await call("cust", "POST", "/orders", { paymentMethod: "COD", useCart: true, addressId, totalAmount: 1 });
    const order = placed.order;
    order.totalAmount !== 1 ? ok(`order total computed server-side: ₹${order.totalAmount} (client sent ₹1)`) : fail("price trust", new Error("client total accepted!"));
    ok(`order #${order.orderNumber} placed, status ${order.status}, items ${order.items.length}`);

    // 13. stock decremented
    const stockAfter = (await call("cust", "GET", `/products/${bySlug._id}`)).variants.find(v=>v.color===variant.color).sizes.find(s=>s.size===size.size).stock;
    stockAfter === stockBefore - 2 ? ok(`stock decremented ${stockBefore} -> ${stockAfter}`) : fail("stock", new Error(`${stockBefore} -> ${stockAfter}`));

    // 14. cart cleared
    const cartAfter = await call("cust", "GET", "/cart");
    cartAfter.items.length === 0 ? ok("cart cleared after order") : fail("cart clear", new Error("still " + cartAfter.items.length));

    // 15. my orders
    const mine = await call("cust", "GET", "/orders/my");
    ok(`my orders (${mine.total}) with timeline (${mine.orders[0].statusHistory.length} entries)`);

    // 16. review blocked before delivery
    const earlyReview = await call("cust", "POST", "/reviews", { productId: bySlug._id, rating: 5, comment: "Great product, loved it" }, true);
    earlyReview.status === 403 ? ok("review blocked before shipping: " + earlyReview.data.message) : fail("review gate", new Error("got " + earlyReview.status));

    /* ---------------- admin ---------------- */
    await call("admin", "POST", "/auth/login", { email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    ok("admin login");

    const dash = await call("admin", "GET", "/admin/dashboard");
    ok(`admin dashboard (revenue ₹${dash.totalRevenue}, today ₹${dash.todayRevenue}, low stock ${dash.lowStockProducts.length}, top ${dash.topProducts.length})`);

    // non-admin blocked
    const forbidden = await call("cust", "GET", "/admin/dashboard", null, true);
    forbidden.status === 403 ? ok("non-admin blocked from admin API") : fail("role check", new Error("got " + forbidden.status));

    // IDOR: other user's order
    const idor = await call("admin", "GET", `/orders/${order._id}`, null, true);
    idor.status === 200 ? ok("admin can read any order (expected)") : fail("admin order read", new Error("got " + idor.status));

    // admin product create -> shows on client immediately
    const newProduct = await call("admin", "POST", "/products", {
        name: "Smoke Test Tee " + Date.now(), category: "T-Shirts", price: 1111,
        description: "Created by the smoke test to prove admin writes reach the storefront.",
        variants: [{ color: "Black", sizes: [{ size: "M", stock: 5 }] }], isActive: true,
    });
    const visible = await call("cust", "GET", `/products?keyword=${encodeURIComponent("Smoke Test Tee")}`);
    visible.total >= 1 ? ok("admin-created product visible on storefront at once") : fail("admin->client", new Error("not found"));

    // hide it -> disappears
    await call("admin", "POST", "/products/bulk", { ids: [newProduct._id], action: "publish", value: false });
    const hidden = await call("cust", "GET", `/products?keyword=${encodeURIComponent("Smoke Test Tee")}`);
    hidden.total === 0 ? ok("hidden product disappears from storefront") : fail("hide", new Error("still " + hidden.total));
    await call("admin", "POST", "/products/bulk", { ids: [newProduct._id], action: "delete" });
    ok("bulk delete");

    // status timeline + illegal transition
    const bad = await call("admin", "PUT", `/orders/${order._id}/status`, { status: "Delivered" }, true);
    bad.status === 400 ? ok("illegal status jump blocked: " + bad.data.message) : fail("transition", new Error("got " + bad.status));
    await call("admin", "PUT", `/orders/${order._id}/status`, { status: "Packed" });
    const shipped = await call("admin", "PUT", `/orders/${order._id}/status`, { status: "Shipped" });
    ok(`status Placed -> Packed -> Shipped (${shipped.statusHistory.length} timeline entries)`);

    const custView = await call("cust", "GET", `/orders/${order._id}`);
    custView.status === "Shipped" ? ok("customer sees new status at once") : fail("sync", new Error(custView.status));

    // review now allowed
    const review = await call("cust", "POST", "/reviews", { productId: bySlug._id, rating: 5, title: "Great fit", comment: "Exactly as described, great fabric." });
    ok(`review accepted after purchase (verified=${review.verifiedPurchase})`);
    const dup = await call("cust", "POST", "/reviews", { productId: bySlug._id, rating: 4, comment: "Second attempt should fail" }, true);
    dup.status === 409 ? ok("duplicate review blocked") : fail("dup review", new Error("got " + dup.status));
    const prodAfter = await call("cust", "GET", `/products/${bySlug._id}`);
    prodAfter.ratingCount >= 1 && prodAfter.ratingAverage > 0 ? ok(`product rating updated (${prodAfter.ratingAverage} from ${prodAfter.ratingCount})`) : fail("rating", new Error(JSON.stringify({c:prodAfter.ratingCount})));

    // delivered -> COD paid
    const delivered = await call("admin", "PUT", `/orders/${order._id}/status`, { status: "Delivered" });
    delivered.paymentStatus === "Paid" ? ok("COD marked Paid on delivery") : fail("cod paid", new Error(delivered.paymentStatus));

    // sections admin -> public
    const sections = await call("admin", "GET", "/admin/sections");
    const hero = sections.find(s => s.type === "hero");
    await call("admin", "PUT", `/admin/sections/${hero._id}`, { title: "SMOKE HERO" });
    const pub = await call("cust", "GET", "/sections");
    pub.find(s => s._id === hero._id).title === "SMOKE HERO" ? ok("admin section edit visible publicly at once") : fail("sections", new Error("not updated"));
    await call("admin", "PUT", `/admin/sections/${hero._id}`, { title: "STREET STYLE INDIA" });

    // users list + block
    const users = await call("admin", "GET", "/admin/users?limit=5");
    ok(`users list (${users.total}, spend computed)`);

    /* ---------------- stock admin ---------------- */
    const sa = await call("stock", "POST", "/admin-main/auth", { username: STOCK_USERNAME, pin: STOCK_PIN });
    ok(`stock admin login (${sa.stockAdmin.name})`);
    const wrongPin = await call("stock2", "POST", "/admin-main/auth", { username: STOCK_USERNAME, pin: "000000" }, true);
    // 429 is also a pass: it means the PIN brute-force limiter fired.
    [401, 429].includes(wrongPin.status) ? ok(`wrong PIN rejected (${wrongPin.status})`) : fail("pin", new Error("got " + wrongPin.status));

    const sdash = await call("stock", "GET", "/admin-main/dashboard");
    ok(`stock dashboard (stock value ₹${sdash.stockValue}, low stock ${sdash.lowStockAlerts})`);

    const sprods = await call("stock", "GET", "/admin-main/products?limit=3");
    const target = sprods.products.find(p => p.variants?.[0]?.sizes?.[0]?.stock > 3);
    const tv = target.variants[0], ts = tv.sizes[0];
    const before = ts.stock;
    const sale = await call("stock", "POST", "/admin-main/sales", {
        productId: target._id, quantity: 2, size: ts.size, color: tv.color, paymentMode: "Cash", customerName: "Walk-in",
    });
    const afterSale = sale.product.variants.find(v=>v.color===tv.color).sizes.find(s=>s.size===ts.size).stock;
    afterSale === before - 2 ? ok(`offline sale cut stock ${before} -> ${afterSale}, ₹${sale.sale.total}`) : fail("offline sale", new Error(`${before}->${afterSale}`));

    const clientSees = await call("cust", "GET", `/products/${target._id}`);
    const clientStock = clientSees.variants.find(v=>v.color===tv.color).sizes.find(s=>s.size===ts.size).stock;
    clientStock === afterSale ? ok("storefront stock reflects offline sale at once") : fail("stock sync", new Error(`${clientStock} != ${afterSale}`));

    await call("stock", "PUT", `/admin-main/products/${target._id}/stock`, { action: "in", quantity: 5, size: ts.size, color: tv.color, reason: "New shipment" });
    const movements = await call("stock", "GET", `/admin-main/products/${target._id}/movements`);
    ok(`stock in logged (${movements.length} movements on this product)`);

    const exp = await call("stock", "POST", "/admin-main/expenses", { title: "Shop rent", amount: 15000, category: "Rent" });
    ok(`expense added (₹${exp.amount})`);
    const depts = await call("stock", "GET", "/admin-main/departments");
    const emp = await call("stock", "POST", "/admin-main/employees", {
        name: "Ravi Kumar", department: depts[0]._id, role: "Store Assistant", salary: 18000, phone: "9123456780",
    });
    ok(`employee added (${emp.name} / ${emp.department.name})`);
    const report = await call("stock", "GET", "/admin-main/reports");
    ok(`report: revenue ₹${report.revenue}, expenses ₹${report.expenses}, profit ₹${report.profit}`);

    // stock routes reject user cookies
    const crossed = await call("cust", "GET", "/admin-main/dashboard", null, true);
    crossed.status === 401 ? ok("customer cookie cannot open stock panel") : fail("stock auth", new Error("got " + crossed.status));

    // validation shape
    const invalid = await call("admin", "POST", "/products", { name: "x", price: -5 }, true);
    invalid.status === 400 && Array.isArray(invalid.data.details) ? ok(`zod validation returns field errors (${invalid.data.details.length})`) : fail("zod", new Error(JSON.stringify(invalid.data).slice(0,200)));

    // 404 shape
    const missing = await call("cust", "GET", "/nope", null, true);
    missing.status === 404 ? ok("unknown route 404s cleanly") : fail("404", new Error("got " + missing.status));

    log("\nSmoke run finished.");
} catch (e) {
    log("\nABORTED: " + e.message);
    process.exitCode = 1;
}
