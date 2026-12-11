import express from "express";
import {
    createOrder,
    getAllOrders,
    getInvoice,
    getMyOrders,
    getOrderById,
    requestCancellation,
    respondCancellation,
    updateOrderStatus,
    updatePaymentStatus,
    verifyPayment,
} from "../controllers/orderController.js";
import { protect, requireAdmin } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import { writeLimiter } from "../middleware/rateLimit.js";
import {
    cancelRequestSchema,
    cancelResponseSchema,
    createOrderSchema,
    listAllOrdersSchema,
    listMyOrdersSchema,
    updatePaymentSchema,
    updateStatusSchema,
    verifyPaymentSchema,
} from "../validators/orderValidators.js";
import { z } from "zod";
import { objectId } from "../validators/common.js";

const router = express.Router();
const idOnly = validate({ params: z.object({ id: objectId }) });

router
    .route("/")
    .post(protect, writeLimiter, validate(createOrderSchema), createOrder)
    .get(protect, requireAdmin, validate(listAllOrdersSchema), getAllOrders);

router.get("/my", protect, validate(listMyOrdersSchema), getMyOrders);
router.post("/:id/verify-payment", protect, validate(verifyPaymentSchema), verifyPayment);
router.get("/:id/invoice", protect, idOnly, getInvoice);
router.get("/:id", protect, idOnly, getOrderById);

router.put("/:id/status", protect, requireAdmin, validate(updateStatusSchema), updateOrderStatus);
router.put("/:id/payment", protect, requireAdmin, validate(updatePaymentSchema), updatePaymentStatus);
router.post("/:id/cancel-request", protect, validate(cancelRequestSchema), requestCancellation);
router.put(
    "/:id/cancel-response",
    protect,
    requireAdmin,
    validate(cancelResponseSchema),
    respondCancellation
);

export default router;
