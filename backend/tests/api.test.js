/**
 * End-to-end tests for the flows the business depends on:
 * signup, login, cart, checkout (COD), order status, and an offline sale.
 *
 * The suite needs a MongoDB to talk to. It tries, in order:
 *   1. TEST_MONGO_URI
 *   2. an in-memory MongoDB (mongodb-memory-server)
 *   3. mongodb://127.0.0.1:27017  (a local mongod, as used in development)
 * If none is reachable the suite is skipped rather than failing the build.
 */
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import request from "supertest";

const DB_NAME = "street-style-india-test";

let app;
let memory;
let skipReason = null;

/** Cookie jar: supertest does not keep cookies between requests. */
const jar = () => {
    let cookies = [];
    return {
        save(response) {
            const set = response.headers["set-cookie"];
            if (set) cookies = [...cookies.filter((c) => !set.some((s) => s.split("=")[0] === c.split("=")[0])), ...set];
            return response;
        },
        header() {
            return cookies.map((c) => c.split(";")[0]).join("; ");
        },
        clear() {
            cookies = [];
        },
    };
};

const connectTo = async (uri) => {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
};

before(async () => {
    process.env.NODE_ENV = "test";
    process.env.JWT_SECRET = process.env.JWT_SECRET || "test-only-secret-value-32-characters";
    process.env.CORS_ORIGINS = "http://localhost:5173";

    const candidates = [];
    if (process.env.TEST_MONGO_URI) candidates.push(process.env.TEST_MONGO_URI);

    try {
        const { MongoMemoryServer } = await import("mongodb-memory-server");
        memory = await MongoMemoryServer.create();
        candidates.push(memory.getUri(DB_NAME));
    } catch {
        // No binary available (offline machine) — fall through to a local mongod.
    }
    candidates.push(`mongodb://127.0.0.1:27017/${DB_NAME}`);

    for (const uri of candidates) {
        try {
            process.env.MONGO_URI = uri;
            await connectTo(uri);
            break;
        } catch {
            /* try the next candidate */
        }
    }

    if (mongoose.connection.readyState !== 1) {
        skipReason = "no MongoDB available (set TEST_MONGO_URI to run these tests)";
        return;
    }

    await mongoose.connection.dropDatabase();

    const { default: buildApp } = await import("../app.js");
    app = buildApp();
});

after(async () => {
    if (mongoose.connection.readyState === 1) {
        await mongoose.connection.dropDatabase();
        await mongoose.connection.close();
    }
    if (memory) await memory.stop();
});

describe("Street Style India API", () => {
    const customer = jar();
    const admin = jar();
    const stock = jar();

    const unique = Date.now();
    const customerEmail = `shopper${unique}@example.com`;
    const adminEmail = `admin${unique}@example.com`;
    const password = "ShopperPass123";

    let productId;
    let orderId;

    it("signs a customer up and keeps them signed in", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const signup = customer.save(
            await request(app)
                .post("/api/auth/register")
                .send({ name: "Test Shopper", email: customerEmail, password })
                .expect(201)
        );
        assert.equal(signup.body.user.email, customerEmail);

        const me = await request(app).get("/api/auth/me").set("Cookie", customer.header()).expect(200);
        assert.equal(me.body.user.email, customerEmail);
    });

    it("refuses a weak password", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const response = await request(app)
            .post("/api/auth/register")
            .send({ name: "Weak", email: `weak${unique}@example.com`, password: "abc" });
        assert.equal(response.status, 400);
    });

    it("signs in again with the right password", async (t) => {
        if (skipReason) return t.skip(skipReason);

        customer.save(
            await request(app).post("/api/auth/login").send({ email: customerEmail, password }).expect(200)
        );

        const wrong = await request(app).post("/api/auth/login").send({ email: customerEmail, password: "Nope12345" });
        assert.equal(wrong.status, 401);
    });

    it("lets an admin create a product that shows on the storefront at once", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const { default: User } = await import("../models/User.js");
        admin.save(
            await request(app)
                .post("/api/auth/register")
                .send({ name: "Test Admin", email: adminEmail, password: "AdminPass123" })
                .expect(201)
        );
        await User.updateOne({ email: adminEmail }, { role: "admin" });
        admin.clear();
        admin.save(
            await request(app).post("/api/auth/login").send({ email: adminEmail, password: "AdminPass123" }).expect(200)
        );

        const created = await request(app)
            .post("/api/products")
            .set("Cookie", admin.header())
            .send({
                name: `Test Oversized Tee ${unique}`,
                category: "T-Shirts",
                price: 999,
                description: "A test product created by the automated suite.",
                images: ["https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600"],
                variants: [
                    {
                        color: "Black",
                        colorHex: "#000000",
                        images: ["https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600"],
                        sizes: [
                            { size: "M", stock: 10 },
                            { size: "L", stock: 4 },
                        ],
                    },
                ],
            })
            .expect(201);

        productId = created.body._id;
        assert.equal(created.body.availableStock, 14);

        const storefront = await request(app).get("/api/products").expect(200);
        assert.ok(storefront.body.products.some((p) => p._id === productId));
    });

    it("refuses a product create from a signed-in customer", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const response = await request(app)
            .post("/api/products")
            .set("Cookie", customer.header())
            .send({ name: "Nope", category: "T-Shirts", price: 10, description: "should not be allowed" });
        assert.equal(response.status, 403);
    });

    it("adds to the cart and prices it on the server", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const cart = await request(app)
            .post("/api/cart")
            .set("Cookie", customer.header())
            .send({ productId, size: "M", color: "Black", quantity: 2 })
            .expect(201);

        assert.equal(cart.body.items.length, 1);
        assert.equal(cart.body.summary.itemsTotal, 1998);
    });

    it("refuses more than the stock on hand", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const response = await request(app)
            .post("/api/cart")
            .set("Cookie", customer.header())
            .send({ productId, size: "L", color: "Black", quantity: 99 });
        assert.equal(response.status, 400);
    });

    it("places a COD order, ignoring any price the browser sends", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const addresses = await request(app)
            .post("/api/auth/addresses")
            .set("Cookie", customer.header())
            .send({
                label: "Home",
                fullName: "Test Shopper",
                phone: "9876543210",
                addressLine1: "1 Test Street",
                city: "Hyderabad",
                state: "Telangana",
                pincode: "500001",
            })
            .expect(201);

        const addressId = addresses.body[0]._id;

        const order = await request(app)
            .post("/api/orders")
            .set("Cookie", customer.header())
            .send({ paymentMethod: "COD", useCart: true, addressId, totalAmount: 1 })
            .expect(201);

        orderId = order.body.order._id;
        assert.equal(order.body.order.itemsTotal, 1998);
        assert.equal(order.body.order.totalAmount, 1998); // free shipping over ₹999
        assert.equal(order.body.order.status, "Placed");

        const product = await request(app).get(`/api/products/${productId}`).expect(200);
        assert.equal(product.body.availableStock, 12); // 14 - 2

        const cart = await request(app).get("/api/cart").set("Cookie", customer.header()).expect(200);
        assert.equal(cart.body.items.length, 0);
    });

    it("shows the order in My Orders", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const mine = await request(app).get("/api/orders/my").set("Cookie", customer.header()).expect(200);
        assert.ok(mine.body.orders.some((o) => o._id === orderId));
    });

    it("keeps one customer out of another customer's order", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const other = jar();
        other.save(
            await request(app)
                .post("/api/auth/register")
                .send({ name: "Nosy", email: `nosy${unique}@example.com`, password })
                .expect(201)
        );

        const response = await request(app).get(`/api/orders/${orderId}`).set("Cookie", other.header());
        assert.equal(response.status, 403);
    });

    it("refuses an illegal status jump and accepts a legal one", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const illegal = await request(app)
            .put(`/api/orders/${orderId}/status`)
            .set("Cookie", admin.header())
            .send({ status: "Delivered" });
        assert.equal(illegal.status, 400);

        const packed = await request(app)
            .put(`/api/orders/${orderId}/status`)
            .set("Cookie", admin.header())
            .send({ status: "Packed" })
            .expect(200);
        assert.equal(packed.body.status, "Packed");

        const mine = await request(app).get(`/api/orders/${orderId}`).set("Cookie", customer.header()).expect(200);
        assert.equal(mine.body.status, "Packed");
        assert.ok(mine.body.statusHistory.length >= 2);
    });

    it("refuses an online payment while Razorpay is not configured", async (t) => {
        if (skipReason) return t.skip(skipReason);
        if (process.env.RAZORPAY_KEY_ID) return t.skip("Razorpay keys are set; covered by the manual checklist");

        await request(app)
            .post("/api/cart")
            .set("Cookie", customer.header())
            .send({ productId, size: "M", color: "Black", quantity: 1 })
            .expect(201);

        const addresses = await request(app).get("/api/auth/addresses").set("Cookie", customer.header()).expect(200);

        const response = await request(app)
            .post("/api/orders")
            .set("Cookie", customer.header())
            .send({ paymentMethod: "Razorpay", useCart: true, addressId: addresses.body[0]._id });

        assert.equal(response.status, 400);
    });

    it("records an offline sale from the stock panel and cuts the stock", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const { default: StockAdmin } = await import("../models/StockAdmin.js");
        await StockAdmin.create({ username: `teststock${unique}`, name: "Test Stock Admin", pin: "135790" });

        stock.save(
            await request(app)
                .post("/api/admin-main/auth")
                .send({ username: `teststock${unique}`, pin: "135790" })
                .expect(200)
        );

        const before = await request(app).get(`/api/products/${productId}`).expect(200);

        await request(app)
            .post("/api/admin-main/sales")
            .set("Cookie", stock.header())
            .send({ productId, quantity: 2, size: "M", color: "Black", price: 999, paymentMode: "Cash" })
            .expect(201);

        const after_ = await request(app).get(`/api/products/${productId}`).expect(200);
        assert.equal(after_.body.availableStock, before.body.availableStock - 2);
    });

    it("keeps a customer session out of the stock panel", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const response = await request(app).get("/api/admin-main/dashboard").set("Cookie", customer.header());
        assert.equal(response.status, 401);
    });

    it("blocks a write from an origin that is not on the list", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const response = await request(app)
            .post("/api/auth/login")
            .set("Origin", "https://not-our-site.example")
            .send({ email: "someone@example.com", password: "whatever123" });

        assert.equal(response.status, 403);
        assert.match(response.body.message, /unrecognised origin/i);
    });

    it("answers the health check", async (t) => {
        if (skipReason) return t.skip(skipReason);

        const response = await request(app).get("/api/health").expect(200);
        assert.equal(response.body.status, "ok");
    });
});
