import express from "express";
import cors from "cors";
import helmet from "helmet";

import { env } from "./config/env.js";
import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./routes/auth.routes.js";
import patientsRoutes from "./routes/patients.routes.js";
import doctorsRoutes from "./routes/doctors.routes.js";
import schedulesRoutes from "./routes/schedules.routes.js";
import queuesRoutes from "./routes/queues.routes.js";
import medicalRecordsRoutes from "./routes/medicalRecords.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import statsRoutes from "./routes/stats.routes.js";
import publicRoutes from "./routes/public.routes.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

const app = express();

// Header keamanan dasar (Subbab 7.2).
app.disable("x-powered-by");
app.use(helmet());

// Pembatasan origin: hanya domain Frontend QQ Clinic yang sah.
app.use(
  cors({
    origin(origin, callback) {
      // Permintaan tanpa Origin (curl, health check internal) tetap diizinkan.
      if (!origin || env.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      const error = new Error("Origin tidak diizinkan oleh kebijakan CORS.");
      error.status = 403;
      callback(error);
    },
    credentials: true,
  }),
);

// Parser body JSON & form-urlencoded dengan batas ukuran wajar.
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// ---------- Routing ----------
app.use("/api", healthRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/patients", patientsRoutes);
app.use("/api/doctors", doctorsRoutes);
app.use("/api/schedules", schedulesRoutes);
app.use("/api/queues", queuesRoutes);
app.use("/api/medical-records", medicalRecordsRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api", statsRoutes); // /api/settings, /api/dashboard

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
