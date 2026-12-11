/**
 * Seeds sample data.
 *
 *   npm run seed                                  # products + home sections + admin + demo customer
 *   npm run seed -- --admin-email=you@mail.com --admin-password='S3curePass!'
 *   npm run seed -- --products-only
 *   npm run seed:destroy                          # wipes products, orders, reviews, sections, carts
 *
 * Credentials are never printed unless this script generated them.
 */
import crypto from "crypto";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import products from "./data/products.js";
import sections from "./data/sections.js";
import Cart from "./models/Cart.js";
import HomePageSection from "./models/HomePageSection.js";
import Order from "./models/Order.js";
import Product from "./models/Product.js";
import Review from "./models/Review.js";
import User from "./models/User.js";

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
/* A flag wins; otherwise the matching SEED_ variable from the env file, so the
   production seed can run without any secret on the command line. */
const envName = (name) => `SEED_${name.replace(/-/g, "_").toUpperCase()}`;
const value = (name, fallback) => {
    const hit = args.find((a) => a.startsWith(`--${name}=`));
    if (hit) return hit.split("=").slice(1).join("=");
    return process.env[envName(name)] || fallback;
};

const strongPassword = () => `Ssi${crypto.randomBytes(6).toString("base64url")}1`;

const destroy = async () => {
    await Promise.all([
        Order.deleteMany(),
        Product.deleteMany(),
        Review.deleteMany(),
        HomePageSection.deleteMany(),
        Cart.deleteMany(),
    ]);
    if (flag("users")) await User.deleteMany();
    console.log("Sample data removed." + (flag("users") ? " Users removed too." : " Users kept."));
};

const seed = async () => {
    const productsOnly = flag("products-only");

    await Promise.all([Product.deleteMany(), Review.deleteMany(), Cart.deleteMany()]);
    // save() (not insertMany) so slugs and stock totals are computed.
    const created = [];
    for (const data of products) {
        created.push(await new Product(data).save());
    }
    console.log(`${created.length} products created.`);

    if (!productsOnly) {
        await HomePageSection.deleteMany();
        await HomePageSection.insertMany(sections);
        console.log(`${sections.length} home page sections created.`);
    }

    if (productsOnly) return;

    /* ------------------------------ admin user ------------------------------ */
    const adminEmail = String(value("admin-email", "admin@streetstyleindia.in")).toLowerCase();
    let adminPassword = value("admin-password");
    let generated = false;
    if (!adminPassword) {
        adminPassword = strongPassword();
        generated = true;
    }

    let admin = await User.findOne({ email: adminEmail });
    if (admin) {
        admin.role = "admin";
        if (value("admin-password")) admin.password = adminPassword;
        await admin.save();
        console.log(`Admin already existed, role confirmed: ${adminEmail}`);
        if (value("admin-password")) console.log("Admin password reset to the value you passed.");
    } else {
        const last = await User.findOne().sort({ customerId: -1 }).select("customerId").lean();
        admin = await User.create({
            customerId: (last?.customerId || 1000) + 1,
            name: value("admin-name", "SSI Admin"),
            email: adminEmail,
            password: adminPassword,
            role: "admin",
        });
        console.log(`Admin created: ${adminEmail}`);
        if (generated) {
            console.log(`Generated admin password: ${adminPassword}`);
            console.log("Save it in your password manager and change it after first sign-in.");
        }
    }

    /* ---------------------------- demo customers ---------------------------- */
    if (flag("with-demo-customer") || flag("with-demo-orders")) {
        const highest = await User.findOne().sort({ customerId: -1 }).select("customerId").lean();
        let nextId = (highest?.customerId || 1000) + 1;
        const demoPassword = value("demo-password") || strongPassword();

        for (const person of DEMO_PEOPLE) {
            let user = await User.findOne({ email: person.email });
            if (user) {
                if (value("demo-password")) {
                    user.password = demoPassword;
                    await user.save();
                }
            } else {
                user = await User.create({
                    customerId: nextId++,
                    name: person.name,
                    email: person.email,
                    password: demoPassword,
                    phone: person.phone,
                    addresses: [{ ...person.address, label: "Home", isDefault: true }],
                });
            }
            person.user = user;
        }
        console.log(`${DEMO_PEOPLE.length} demo customers ready. Shared password: ${demoPassword}`);

        if (flag("with-demo-orders")) {
            await seedDemoOrders(created);
        }
    }
};

/* ---------------------------------------------------------------------------
 * Demo shoppers, their orders and their reviews.
 * They give the admin dashboard, My Orders, invoices and the review list real
 * numbers to show before the first real customer arrives.
 * ------------------------------------------------------------------------- */
const DEMO_PEOPLE = [
    {
        name: "Demo Customer",
        email: "customer@streetstyleindia.in",
        phone: "9876543210",
        address: {
            fullName: "Demo Customer",
            phone: "9876543210",
            addressLine1: "12, MG Road",
            addressLine2: "Near Metro Station",
            city: "Hyderabad",
            state: "Telangana",
            pincode: "500081",
        },
    },
    {
        name: "Ananya Rao",
        email: "ananya@example.com",
        phone: "9812345670",
        address: {
            fullName: "Ananya Rao",
            phone: "9812345670",
            addressLine1: "402, Palm Residency",
            addressLine2: "Koramangala 5th Block",
            city: "Bengaluru",
            state: "Karnataka",
            pincode: "560095",
        },
    },
    {
        name: "Rohit Sharma",
        email: "rohit@example.com",
        phone: "9798765432",
        address: {
            fullName: "Rohit Sharma",
            phone: "9798765432",
            addressLine1: "7/3, Linking Road",
            city: "Mumbai",
            state: "Maharashtra",
            pincode: "400050",
        },
    },
];

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

/** Build an order item from a product, taking the first colour and size in stock. */
const lineFrom = (product, quantity) => {
    const variant = product.variants?.[0];
    const size = variant?.sizes?.find((s) => s.stock > 0)?.size || "M";
    const price = Math.round(product.price * (1 - (product.discount || 0) / 100));
    return {
        productId: product._id,
        name: product.name,
        slug: product.slug,
        price,
        mrp: product.price,
        quantity,
        size,
        color: variant?.color || "Black",
        image: product.images?.[0],
        lineTotal: price * quantity,
    };
};

const seedDemoOrders = async (catalogue) => {
    await Order.deleteMany();

    const pick = (sku) => catalogue.find((p) => p.sku === sku) || catalogue[0];
    const freeShippingOver = Number(process.env.FREE_SHIPPING_THRESHOLD || 999);
    const shippingFee = Number(process.env.SHIPPING_FEE || 79);

    /** status, days ago, who, what, how they paid. */
    const plan = [
        { status: "Delivered", days: 21, who: 0, items: [["SSI-HOOD-001", 1], ["SSI-TEE-001", 2]], pay: "Razorpay" },
        { status: "Delivered", days: 14, who: 1, items: [["SSI-OVR-001", 1]], pay: "COD" },
        { status: "Delivered", days: 9, who: 2, items: [["SSI-JKT-001", 1], ["SSI-ACC-001", 1]], pay: "Razorpay" },
        { status: "Shipped", days: 4, who: 1, items: [["SSI-BOT-002", 1]], pay: "Razorpay" },
        { status: "Packed", days: 2, who: 0, items: [["SSI-SHT-001", 1], ["SSI-TEE-003", 1]], pay: "COD" },
        { status: "Placed", days: 1, who: 2, items: [["SSI-HOOD-003", 1]], pay: "COD" },
        { status: "Placed", days: 0, who: 0, items: [["SSI-ACC-002", 2]], pay: "COD" },
        { status: "Cancelled", days: 6, who: 1, items: [["SSI-BOT-003", 1]], pay: "COD" },
    ];

    const PATH = ["Placed", "Packed", "Shipped", "Delivered"];
    let orderNumber = 1000;
    const delivered = [];

    for (const row of plan) {
        const person = DEMO_PEOPLE[row.who];
        const items = row.items.map(([sku, qty]) => lineFrom(pick(sku), qty));
        const itemsTotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
        const discountTotal = items.reduce((sum, i) => sum + ((i.mrp || i.price) - i.price) * i.quantity, 0);
        const shipping = itemsTotal >= freeShippingOver ? 0 : shippingFee;
        const placedAt = daysAgo(row.days);

        /* Walk the status path so the timeline on the order page looks real. */
        const steps = row.status === "Cancelled" ? ["Placed", "Cancelled"] : PATH.slice(0, PATH.indexOf(row.status) + 1);
        const statusHistory = steps.map((status, index) => ({
            status,
            at: new Date(placedAt.getTime() + index * 36 * 60 * 60 * 1000),
            by: status === "Placed" ? "customer" : "admin",
        }));

        const paid = row.pay === "Razorpay" ? row.status !== "Cancelled" : row.status === "Delivered";

        const order = await Order.create({
            orderNumber: ++orderNumber,
            userId: person.user._id,
            items,
            shippingAddress: { ...person.address, country: "India" },
            paymentMethod: row.pay,
            paymentStatus: row.status === "Cancelled" && row.pay === "Razorpay" ? "Refunded" : paid ? "Paid" : "Pending",
            ...(row.pay === "Razorpay" && paid
                ? { razorpay: { orderId: `order_demo${orderNumber}`, paymentId: `pay_demo${orderNumber}` } }
                : {}),
            itemsTotal,
            discountTotal,
            shippingFee: shipping,
            codFee: 0,
            totalAmount: itemsTotal + shipping,
            status: row.status,
            statusHistory,
            stockApplied: true,
            stockRestored: row.status === "Cancelled",
            ...(row.status === "Cancelled"
                ? { cancellationStatus: "Accepted", cancellationReason: "Ordered the wrong size" }
                : {}),
            ...(row.status === "Delivered"
                ? { deliveredAt: statusHistory[statusHistory.length - 1].at }
                : {}),
            createdAt: placedAt,
            updatedAt: statusHistory[statusHistory.length - 1].at,
        });

        if (row.status === "Delivered") delivered.push({ order, person });
    }
    console.log(`${plan.length} demo orders created (Placed through Delivered, one cancelled).`);

    /* ------------------------------- reviews -------------------------------- */
    const words = [
        { rating: 5, title: "Exactly as shown", comment: "Fit is true to size and the fabric feels thick. Washed it twice, no shrinking." },
        { rating: 4, title: "Good buy", comment: "Comfortable and the colour is accurate. Delivery took a day longer than promised." },
        { rating: 5, title: "Worth it", comment: "Quality is better than what I expected at this price. Ordering another colour." },
        { rating: 4, title: "Nice fit", comment: "Roomy without looking oversized on me. Stitching is neat." },
    ];

    let made = 0;
    for (const { order, person } of delivered) {
        for (const item of order.items) {
            const w = words[made % words.length];
            const exists = await Review.findOne({ productId: item.productId, userId: person.user._id });
            if (exists) continue;
            await Review.create({
                productId: item.productId,
                userId: person.user._id,
                orderId: order._id,
                name: person.name,
                rating: w.rating,
                title: w.title,
                comment: w.comment,
                verifiedPurchase: true,
                status: "published",
            });
            made += 1;
        }
    }

    /* Keep each product's rating summary in step with the reviews just written. */
    for (const product of await Product.find().select("_id")) {
        const stats = await Review.aggregate([
            { $match: { productId: product._id, status: "published" } },
            { $group: { _id: null, count: { $sum: 1 }, average: { $avg: "$rating" } } },
        ]);
        await Product.updateOne(
            { _id: product._id },
            {
                ratingCount: stats[0]?.count || 0,
                ratingAverage: stats[0] ? Math.round(stats[0].average * 10) / 10 : 0,
            }
        );
    }
    console.log(`${made} verified reviews created.`);
};

const run = async () => {
    try {
        await connectDB({ retries: 3 });
        if (flag("destroy") || args[0] === "-d") await destroy();
        else await seed();
        await mongoose.connection.close();
        process.exit(0);
    } catch (error) {
        console.error("Seeding failed:", error.message);
        process.exit(1);
    }
};

run();
