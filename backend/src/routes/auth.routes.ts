import { Router } from "express";
import { rateLimit } from "express-rate-limit";


import {
  register,
  registerAdvisor,
  login,
  getMe,
  resendVerification,
} from "../controllers/auth.controller.js";

import { checkJwt } from "../config/auth0.js";

const router = Router();
const resendVerificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

// User registration
router.post("/register", register);
router.post("/register/advisor", registerAdvisor);
router.post(
  "/resend-verification",
  resendVerificationLimiter,
  resendVerification
);
// User login
router.post("/login", login);

// Get authenticated user
router.get("/me", checkJwt, getMe);

export default router;

