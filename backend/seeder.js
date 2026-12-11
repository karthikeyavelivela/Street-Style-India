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
const value = (name, fallback) => {
    const hit = args.find((a) => a.startsWith(`--${name}=`));
    return hit ? hit.split("=").slice(1).join("=") : fallback;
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

    /* ---------------------------- demo customer ----------------------------- */
    if (flag("with-demo-customer")) {
        const demoEmail = "customer@streetstyleindia.in";
        if (!(await User.findOne({ email: demoEmail }))) {
            const demoPassword = strongPassword();
            await User.create({
                customerId: (admin.customerId || 1000) + 1,
                name: "Demo Customer",
                email: demoEmail,
                password: demoPassword,
                phone: "9876543210",
                addresses: [
                    {
                        label: "Home",
                        fullName: "Demo Customer",
                        phone: "9876543210",
                        addressLine1: "12, MG Road",
                        city: "Hyderabad",
                        state: "Telangana",
                        pincode: "500081",
                        isDefault: true,
                    },
                ],
            });
            console.log(`Demo customer created: ${demoEmail} / ${demoPassword}`);
        }
    }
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
