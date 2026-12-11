import express from "express";
import {
    canReview,
    createReview,
    deleteReview,
    getReviews,
    updateReview,
} from "../controllers/reviewController.js";
import { optionalAuth, protect } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import {
    createReviewSchema,
    listReviewsSchema,
    updateReviewSchema,
} from "../validators/catalogValidators.js";
import { z } from "zod";
import { objectId } from "../validators/common.js";

const router = express.Router();

router.get("/", optionalAuth, validate(listReviewsSchema), getReviews);
router.get(
    "/can-review/:productId",
    protect,
    validate({ params: z.object({ productId: objectId }) }),
    canReview
);
router.post("/", protect, validate(createReviewSchema), createReview);
router
    .route("/:id")
    .put(protect, validate(updateReviewSchema), updateReview)
    .delete(protect, validate({ params: z.object({ id: objectId }) }), deleteReview);

export default router;
