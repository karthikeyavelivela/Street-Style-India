import express from "express";
import {
    createSection,
    deleteSection,
    getAllUsers,
    getDashboardStats,
    getSections,
    getUploadSignature,
    reorderSections,
    updateSection,
    updateUser,
} from "../controllers/adminController.js";
import { protect, requireAdmin } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import {
    createSectionSchema,
    listUsersSchema,
    reorderSectionsSchema,
    updateSectionSchema,
    updateUserSchema,
    uploadSignatureSchema,
} from "../validators/adminValidators.js";
import { z } from "zod";
import { objectId } from "../validators/common.js";

const router = express.Router();

// Every route below is admin-only — checked on the server, not in the UI.
router.use(protect, requireAdmin);

router.get("/dashboard", getDashboardStats);

router.get("/users", validate(listUsersSchema), getAllUsers);
router.put("/users/:id", validate(updateUserSchema), updateUser);

router.get("/sections", getSections);
router.post("/sections", validate(createSectionSchema), createSection);
router.put("/sections/reorder", validate(reorderSectionsSchema), reorderSections);
router.put("/sections/:id", validate(updateSectionSchema), updateSection);
router.delete("/sections/:id", validate({ params: z.object({ id: objectId }) }), deleteSection);

router.post("/uploads/signature", validate(uploadSignatureSchema), getUploadSignature);

export default router;
