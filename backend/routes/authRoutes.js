import express from "express";
import {
    addAddress,
    changePassword,
    deleteAddress,
    forgotPassword,
    getWishlist,
    listAddresses,
    login,
    logout,
    me,
    refresh,
    register,
    resetPassword,
    setDefaultAddress,
    toggleWishlist,
    updateAddress,
    updateProfile,
} from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import { authLimiter } from "../middleware/rateLimit.js";
import {
    addAddressSchema,
    changePasswordSchema,
    forgotPasswordSchema,
    loginSchema,
    registerSchema,
    resetPasswordSchema,
    updateAddressSchema,
    updateProfileSchema,
    wishlistParam,
} from "../validators/authValidators.js";
import { z } from "zod";
import { objectId } from "../validators/common.js";

const router = express.Router();

router.post("/register", authLimiter, validate(registerSchema), register);
router.post("/login", authLimiter, validate(loginSchema), login);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.get("/me", protect, me);

router.post("/forgot-password", authLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post("/reset-password", authLimiter, validate(resetPasswordSchema), resetPassword);
router.post("/change-password", protect, validate(changePasswordSchema), changePassword);

router.get("/profile", protect, me);
router.put("/profile", protect, validate(updateProfileSchema), updateProfile);

router
    .route("/addresses")
    .get(protect, listAddresses)
    .post(protect, validate(addAddressSchema), addAddress);
router
    .route("/addresses/:id")
    .put(protect, validate(updateAddressSchema), updateAddress)
    .delete(protect, validate({ params: z.object({ id: objectId }) }), deleteAddress);
router.put(
    "/addresses/:id/default",
    protect,
    validate({ params: z.object({ id: objectId }) }),
    setDefaultAddress
);

router.get("/wishlist", protect, getWishlist);
router.post("/wishlist/:productId", protect, validate(wishlistParam), toggleWishlist);

export default router;
