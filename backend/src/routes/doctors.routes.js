import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.js";
import { listDoctors, getDoctor, createDoctor, updateDoctor, deleteDoctor } from "../controllers/doctors.controller.js";

const router = Router();

router.get("/", listDoctors); // publik untuk lihat jadwal/dokter
router.get("/:id", getDoctor);
router.post("/", authenticate, authorize("admin", "super_admin"), createDoctor);
router.put("/:id", authenticate, authorize("admin", "super_admin"), updateDoctor);
router.delete("/:id", authenticate, authorize("admin", "super_admin"), deleteDoctor);

export default router;
