import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.js";
import { listUsers, createUser, updateUser, toggleUserStatus, deleteUser, getPermissions, updatePermissions, getSettings, updateSettings, getLogs, getDashboardStats } from "../controllers/admin.controller.js";

const router = Router();
router.use(authenticate);
router.use(authorize("super_admin"));

// Users
router.get("/users", listUsers);
router.post("/users", createUser);
router.put("/users/:id", updateUser);
router.patch("/users/:id/status", toggleUserStatus);
router.delete("/users/:id", deleteUser);

// Permissions
router.get("/permissions", getPermissions);
router.put("/permissions", updatePermissions);

// Settings
router.get("/settings", getSettings);
router.put("/settings", updateSettings);

// Logs
router.get("/logs", getLogs);

// Dashboard
router.get("/dashboard-stats", getDashboardStats);

export default router;
