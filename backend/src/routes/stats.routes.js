import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.js";
import { getPublicSettings, getOperationalStats } from "../controllers/adminPublic.controller.js";

const router = Router();
router.use(authenticate);

router.get("/settings", getPublicSettings);
router.get("/dashboard", authorize("admin", "super_admin", "doctor"), getOperationalStats);

export default router;
