import { Router } from "express";

import {
  deleteAdminUser,
  getAdminDashboard,
  getAdminUserById,
  getAdminUsers,
  getPendingAdvisorApplications,
  updateAdminUserStatus,
} from "../controllers/admin.controller.js";
import { checkJwt } from "../config/auth0.js";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { requireActiveAccount } from "../middleware/requireActiveAccount.js";

const router = Router();

router.use(checkJwt, requireActiveAccount, requireAdmin);

router.get("/users", getAdminUsers);
router.get("/users/:userId", getAdminUserById);

router.get("/dashboard", getAdminDashboard);
router.get("/advisor-applications", getPendingAdvisorApplications);

router.patch("/users/:userId/status", updateAdminUserStatus);
router.delete("/users/:userId", deleteAdminUser);

export default router;