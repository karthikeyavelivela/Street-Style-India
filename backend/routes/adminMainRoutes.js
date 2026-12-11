import express from "express";
import {
    authenticateStockAdmin,
    changePin,
    createDepartment,
    createEmployee,
    createExpense,
    createOfflineSale,
    createProduct,
    deleteEmployee,
    deleteExpense,
    deleteOfflineSale,
    deleteProduct,
    getDashboardStats,
    getDepartments,
    getEmployees,
    getExpenses,
    getOfflineSales,
    getProducts,
    getReports,
    getStockMovements,
    getStockUploadSignature,
    globalSearch,
    logoutStockAdmin,
    stockAdminMe,
    updateEmployee,
    updateExpense,
    updateProduct,
    updateProductStock,
} from "../controllers/stockAdminController.js";
import { protectStockAdmin } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import { pinLimiter } from "../middleware/rateLimit.js";
import {
    changePinSchema,
    dateRangeSchema,
    employeeSchema,
    expenseSchema,
    offlineSaleSchema,
    stockAuthSchema,
    stockUpdateSchema,
    uploadSignatureSchema,
} from "../validators/adminValidators.js";
import { createProductSchema, updateProductSchema } from "../validators/catalogValidators.js";
import { z } from "zod";
import { objectId } from "../validators/common.js";

const router = express.Router();
const idOnly = validate({ params: z.object({ id: objectId }) });

router.post("/auth", pinLimiter, validate(stockAuthSchema), authenticateStockAdmin);
router.post("/logout", logoutStockAdmin);

// Everything below requires a valid stock-admin session.
router.use(protectStockAdmin);

router.get("/me", stockAdminMe);
router.post("/change-pin", validate(changePinSchema), changePin);
router.get("/dashboard", getDashboardStats);
router.get("/reports", validate(dateRangeSchema), getReports);

router
    .route("/products")
    .get(validate(dateRangeSchema), getProducts)
    .post(validate(createProductSchema), createProduct);
router
    .route("/products/:id")
    .put(validate(updateProductSchema), updateProduct)
    .delete(idOnly, deleteProduct);
router.put("/products/:id/stock", validate(stockUpdateSchema), updateProductStock);
router.get("/products/:id/movements", idOnly, getStockMovements);

router
    .route("/sales")
    .get(validate(dateRangeSchema), getOfflineSales)
    .post(validate(offlineSaleSchema), createOfflineSale);
router.delete("/sales/:id", idOnly, deleteOfflineSale);

router
    .route("/employees")
    .get(validate(dateRangeSchema), getEmployees)
    .post(validate(employeeSchema), createEmployee);
router
    .route("/employees/:id")
    .put(validate({ params: z.object({ id: objectId }), body: employeeSchema.body.partial() }), updateEmployee)
    .delete(idOnly, deleteEmployee);

router.route("/departments").get(getDepartments).post(createDepartment);

router
    .route("/expenses")
    .get(validate(dateRangeSchema), getExpenses)
    .post(validate(expenseSchema), createExpense);
router
    .route("/expenses/:id")
    .put(validate({ params: z.object({ id: objectId }), body: expenseSchema.body.partial() }), updateExpense)
    .delete(idOnly, deleteExpense);

router.get("/search", globalSearch);
router.post("/uploads/signature", validate(uploadSignatureSchema), getStockUploadSignature);

export default router;
