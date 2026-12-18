import { Router } from "express";
import { env } from "../config/env.js";

const router = Router();

// Liveness probe untuk memastikan server berjalan saat pengembangan.
// Bukan endpoint fitur — endpoint bisnis ditambahkan pada tahap berikutnya.
router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    service: env.serviceName,
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

export default router;
