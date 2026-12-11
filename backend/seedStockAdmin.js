/**
 * Creates or updates a stock-admin account and the default departments.
 *
 *   npm run seed:stock
 *   npm run seed:stock -- --username=karthik --name="Karthik" --pin=481920
 *   npm run seed:stock -- --username=karthik --reset-pin
 *
 * A PIN you do not supply is generated and printed once.
 */
import crypto from "crypto";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import Department from "./models/Department.js";
import StockAdmin from "./models/StockAdmin.js";

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
/* A flag wins; otherwise the matching SEED_ variable, so a production seed can
   keep the PIN in the env file instead of the command line. */
const envName = (name) => `SEED_${name.replace(/-/g, "_").toUpperCase()}`;
const value = (name, fallback) => {
    const hit = args.find((a) => a.startsWith(`--${name}=`));
    if (hit) return hit.split("=").slice(1).join("=");
    return process.env[envName(name)] || fallback;
};

const randomPin = () => String(crypto.randomInt(100000, 1000000));

const run = async () => {
    try {
        await connectDB({ retries: 3 });

        const username = String(value("username", "stockadmin")).toLowerCase();
        const name = value("name", "Stock Admin");
        const suppliedPin = value("pin");

        if (suppliedPin && !/^\d{6}$/.test(suppliedPin)) {
            throw new Error("--pin must be exactly 6 digits");
        }

        let stockAdmin = await StockAdmin.findOne({ username }).select("+pin");
        let pinToShow = null;

        if (!stockAdmin) {
            const pin = suppliedPin || randomPin();
            stockAdmin = await StockAdmin.create({ username, name, pin });
            if (!suppliedPin) pinToShow = pin;
            console.log(`Stock admin created: ${username}`);
        } else if (suppliedPin || flag("reset-pin")) {
            const pin = suppliedPin || randomPin();
            stockAdmin.pin = pin;
            stockAdmin.name = name;
            stockAdmin.isActive = true;
            stockAdmin.failedAttempts = 0;
            stockAdmin.lockedUntil = undefined;
            await stockAdmin.save();
            if (!suppliedPin) pinToShow = pin;
            console.log(`Stock admin PIN reset: ${username}`);
        } else {
            console.log(`Stock admin already exists: ${username} (pass --reset-pin to change the PIN)`);
        }

        if (pinToShow) {
            console.log(`Generated PIN: ${pinToShow}`);
            console.log("Save it now — it is not stored anywhere readable.");
        }

        const departments = ["Sales", "Warehouse", "Billing", "Logistics", "Management"];
        for (const deptName of departments) {
            await Department.findOneAndUpdate(
                { name: deptName },
                { name: deptName, isActive: true },
                { upsert: true, new: true, setDefaultsOnInsert: true }
            );
        }
        console.log(`${departments.length} departments ready.`);

        await mongoose.connection.close();
        process.exit(0);
    } catch (error) {
        console.error("Stock admin seeding failed:", error.message);
        process.exit(1);
    }
};

run();
