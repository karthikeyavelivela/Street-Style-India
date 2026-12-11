import express from "express";
import {
    addToCart,
    clearCart,
    getCart,
    mergeCart,
    removeFromCart,
    updateCartItem,
} from "../controllers/cartController.js";
import { protect } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import {
    addToCartSchema,
    cartItemParam,
    mergeCartSchema,
    updateCartItemSchema,
} from "../validators/catalogValidators.js";

const router = express.Router();

router.use(protect);

router.route("/").get(getCart).post(validate(addToCartSchema), addToCart).delete(clearCart);
router.post("/merge", validate(mergeCartSchema), mergeCart);
router
    .route("/:itemId")
    .put(validate(updateCartItemSchema), updateCartItem)
    .delete(validate(cartItemParam), removeFromCart);

export default router;
