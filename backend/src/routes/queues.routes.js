import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.js";
import { createQueue, getMyStatus, listTodayQueues, listQueues, getQueue, callQueue, updateQueueStatus } from "../controllers/queues.controller.js";

const router = Router();
router.use(authenticate);

router.post("/", authorize("patient", "admin", "super_admin"), createQueue);
router.get("/my-status", authorize("patient"), getMyStatus);
router.get("/today", authorize("admin", "super_admin", "doctor"), listTodayQueues);
router.get("/", authorize("admin", "super_admin", "doctor"), listQueues);
router.get("/:id", authorize("admin", "super_admin", "doctor", "patient"), getQueue);
router.patch("/:id/call", authorize("admin", "super_admin"), callQueue);
router.patch("/:id/status", authorize("admin", "super_admin", "doctor"), updateQueueStatus);

export default router;
