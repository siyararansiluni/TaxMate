import { Router } from "express";
import { checkJwt } from "../config/auth0.js";
import { requireActiveAccount } from "../middleware/requireActiveAccount.js";
import {
  getMyAdvisorProfile,
  patchMyAdvisorProfile,
} from "../controllers/advisor-profile.controller.js";

import { requireAdvisor } from "../middleware/requireAdvisor.js";

const router = Router();

router.use(checkJwt, requireActiveAccount,requireAdvisor);
router.get("/", getMyAdvisorProfile);
router.patch("/", patchMyAdvisorProfile);

export default router;