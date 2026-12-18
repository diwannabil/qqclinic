import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.js";
import { listSchedules, getSchedule, createSchedule, updateSchedule, deleteSchedule } from "../controllers/schedules.controller.js";

const router = Router();

router.get("/", listSchedules);
router.get("/:id", getSchedule);
router.post("/", authenticate, authorize("admin", "super_admin"), createSchedule);
router.put("/:id", authenticate, authorize("admin", "super_admin"), updateSchedule);
router.delete("/:id", authenticate, authorize("admin", "super_admin"), deleteSchedule);

export default router;
