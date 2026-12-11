import { v2 as cloudinary } from "cloudinary";
import env from "../config/env.js";
import ApiError from "../utils/ApiError.js";

let configured = false;

const configure = () => {
    if (!env.cloudinaryEnabled) {
        throw ApiError.badRequest("Image uploads are not configured (missing Cloudinary keys).");
    }
    if (!configured) {
        cloudinary.config({
            cloud_name: env.CLOUDINARY_CLOUD_NAME,
            api_key: env.CLOUDINARY_API_KEY,
            api_secret: env.CLOUDINARY_API_SECRET,
            secure: true,
        });
        configured = true;
    }
    return cloudinary;
};

/**
 * Builds a SIGNED upload signature. The API secret never leaves the server;
 * the browser posts the file straight to Cloudinary with this signature.
 */
export const createUploadSignature = ({ folder, publicId } = {}) => {
    const cl = configure();
    const timestamp = Math.round(Date.now() / 1000);
    const params = {
        timestamp,
        folder: folder ? `${env.CLOUDINARY_FOLDER}/${folder}` : env.CLOUDINARY_FOLDER,
        ...(publicId ? { public_id: publicId } : {}),
    };

    const signature = cl.utils.api_sign_request(params, env.CLOUDINARY_API_SECRET);

    return {
        signature,
        timestamp,
        folder: params.folder,
        apiKey: env.CLOUDINARY_API_KEY,
        cloudName: env.CLOUDINARY_CLOUD_NAME,
        uploadUrl: `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`,
        // Enforced by Cloudinary itself, not just by our UI.
        allowedFormats: ["jpg", "jpeg", "png", "webp", "avif"],
        maxFileSizeBytes: 5 * 1024 * 1024,
    };
};

export const destroyAsset = async (publicId) => {
    const cl = configure();
    return cl.uploader.destroy(publicId);
};
