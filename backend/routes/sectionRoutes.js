import express from "express";
import { getActiveSections } from "../controllers/adminController.js";

const router = express.Router();

// Public: the storefront home page reads this.
router.get("/", getActiveSections);

export default router;
