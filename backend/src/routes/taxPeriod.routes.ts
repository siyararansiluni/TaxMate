
import { Router } from "express";
import { checkJwt } from "../config/auth0.js";
import { requireActiveAccount } from "../middleware/requireActiveAccount.js";
import {
  getActiveTaxPeriodsController,
  getAllTaxPeriodsController,
} from "../controllers/taxPeriod.controller.js";

const router = Router();

router.use(checkJwt, requireActiveAccount);

router.get("/", getActiveTaxPeriodsController);
router.get("/all", getAllTaxPeriodsController);

export default router;