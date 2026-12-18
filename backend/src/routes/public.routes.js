import { Router } from "express";
import { getPublicQueueSummary } from "../controllers/public.controller.js";

const router = Router();
router.get("/queue-summary", getPublicQueueSummary);

export default router;
