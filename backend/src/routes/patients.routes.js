import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.js";
import { listPatients, getPatient, createPatient, updatePatient, deletePatient } from "../controllers/patients.controller.js";

const router = Router();
router.use(authenticate);

router.get("/", authorize("admin", "super_admin", "doctor"), listPatients);
router.get("/:id", authorize("admin", "super_admin", "doctor", "patient"), getPatient);
router.post("/", authorize("admin", "super_admin"), createPatient);
router.put("/:id", authorize("admin", "super_admin", "patient"), updatePatient);
router.delete("/:id", authorize("admin", "super_admin"), deletePatient);

export default router;
