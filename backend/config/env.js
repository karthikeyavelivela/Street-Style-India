import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const bool = (def) =>
    z
        .string()
        .optional()
        .transform((v) => (v === undefined ? def : v === "true" || v === "1"));

const schema = z.object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(5000),

    // Mongo: MONGO_URI is canonical. MONGODB_URI accepted as an alias because
    // older docs/platform configs used that name (this mismatch caused the outage).
    MONGO_URI: z.string().min(1).optional(),
    MONGODB_URI: z.string().min(1).optional(),

    JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
    JWT_REFRESH_SECRET: z.string().min(16).optional(),
    ACCESS_TOKEN_TTL: z.string().default("15m"),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
    STOCK_ADMIN_TOKEN_TTL: z.string().default("8h"),

    // Comma separated list of allowed browser origins.
    CORS_ORIGINS: z.string().optional(),
    COOKIE_DOMAIN: z.string().optional(),
    TRUST_PROXY: bool(true),

    CLOUDINARY_CLOUD_NAME: z.string().optional(),
    CLOUDINARY_API_KEY: z.string().optional(),
    CLOUDINARY_API_SECRET: z.string().optional(),
    CLOUDINARY_FOLDER: z.string().default("street-style-india"),

    RAZORPAY_KEY_ID: z.string().optional(),
    RAZORPAY_KEY_SECRET: z.string().optional(),
    RAZORPAY_WEBHOOK_SECRET: z.string().optional(),

    FREE_SHIPPING_THRESHOLD: z.coerce.number().nonnegative().default(999),
    SHIPPING_FEE: z.coerce.number().nonnegative().default(79),
    COD_FEE: z.coerce.number().nonnegative().default(0),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`);
    console.error("Invalid environment configuration:\n" + issues.join("\n"));
    console.error("Copy backend/.env.example to backend/.env and fill it in.");
    process.exit(1);
}

const raw = parsed.data;
const mongoUri = raw.MONGO_URI || raw.MONGODB_URI;

if (!mongoUri) {
    console.error("Missing MONGO_URI (or MONGODB_URI). Set your MongoDB connection string.");
    process.exit(1);
}

const env = {
    ...raw,
    MONGO_URI: mongoUri,
    JWT_REFRESH_SECRET: raw.JWT_REFRESH_SECRET || `${raw.JWT_SECRET}:refresh`,
    isProd: raw.NODE_ENV === "production",
    isTest: raw.NODE_ENV === "test",
    corsOrigins: (raw.CORS_ORIGINS || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    razorpayEnabled: Boolean(raw.RAZORPAY_KEY_ID && raw.RAZORPAY_KEY_SECRET),
    cloudinaryEnabled: Boolean(
        raw.CLOUDINARY_CLOUD_NAME && raw.CLOUDINARY_API_KEY && raw.CLOUDINARY_API_SECRET
    ),
};

export default env;
