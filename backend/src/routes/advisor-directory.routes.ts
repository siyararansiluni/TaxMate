import { Router } from "express";
import { checkJwt } from "../config/auth0.js";
import { requireActiveAccount } from "../middleware/requireActiveAccount.js";
import { requireTaxpayer } from "../middleware/requireTaxpayer.js";
import {
  getDirectoryAdvisor,
  getDirectoryAdvisors,
} from "../controllers/advisor-directory.controller.js";

const router = Router();

router.use(checkJwt, requireActiveAccount, requireTaxpayer);
router.get("/", getDirectoryAdvisors);
router.get("/:advisorId", getDirectoryAdvisor);

export default router;