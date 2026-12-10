import mongoose from "mongoose";
import env from "./env.js";

let connecting = null;

/**
 * Connect to MongoDB with bounded retries.
 * Never calls process.exit: a DB blip must not kill the web service
 * (that is what made the Render deploy die permanently before).
 */
export const connectDB = async ({ retries = 5, delayMs = 2000 } = {}) => {
    if (mongoose.connection.readyState === 1) return mongoose.connection;
    if (connecting) return connecting;

    mongoose.set("strictQuery", true);

    connecting = (async () => {
        let lastError;
        for (let attempt = 1; attempt <= retries; attempt += 1) {
            try {
                const conn = await mongoose.connect(env.MONGO_URI, {
                    serverSelectionTimeoutMS: 10000,
                    socketTimeoutMS: 45000,
                    maxPoolSize: 10,
                });
                console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
                return conn.connection;
            } catch (error) {
                lastError = error;
                console.error(`MongoDB connection attempt ${attempt}/${retries} failed: ${error.message}`);
                if (attempt < retries) {
                    await new Promise((r) => setTimeout(r, delayMs * attempt));
                }
            }
        }
        connecting = null;
        throw lastError;
    })();

    return connecting;
};

export const dbState = () => {
    const states = ["disconnected", "connected", "connecting", "disconnecting"];
    return states[mongoose.connection.readyState] ?? "unknown";
};

export default connectDB;
