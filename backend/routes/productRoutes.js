import express from "express";
import {
    bulkUpdateProducts,
    createProduct,
    deleteProduct,
    getProductById,
    getProductMeta,
    getProducts,
    getRelatedProducts,
    updateProduct,
} from "../controllers/productController.js";
import { optionalAuth, protect, requireAdmin } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import {
    bulkProductSchema,
    createProductSchema,
    idOrSlugParam,
    listProductsSchema,
    updateProductSchema,
} from "../validators/catalogValidators.js";
import { z } from "zod";
import { objectId } from "../validators/common.js";

const router = express.Router();

router.get("/", optionalAuth, validate(listProductsSchema), getProducts);
router.get("/meta", getProductMeta);
router.post("/bulk", protect, requireAdmin, validate(bulkProductSchema), bulkUpdateProducts);
router.post("/", protect, requireAdmin, validate(createProductSchema), createProduct);

router.get("/:idOrSlug", optionalAuth, validate(idOrSlugParam), getProductById);
router.get("/:idOrSlug/related", validate(idOrSlugParam), getRelatedProducts);

router.put("/:id", protect, requireAdmin, validate(updateProductSchema), updateProduct);
router.delete(
    "/:id",
    protect,
    requireAdmin,
    validate({ params: z.object({ id: objectId }) }),
    deleteProduct
);

export default router;
