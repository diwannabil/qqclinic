import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.js";
import { getByPatient, getById, createRecord, listRecords } from "../controllers/medicalRecords.controller.js";

const router = Router();
router.use(authenticate);

router.get("/", authorize("admin", "super_admin", "doctor"), listRecords);
router.get("/patient/:patientId", authorize("admin", "super_admin", "doctor", "patient"), getByPatient);
router.get("/:id", authorize("admin", "super_admin", "doctor", "patient"), getById);
router.post("/", authorize("doctor"), createRecord);

export default router;
