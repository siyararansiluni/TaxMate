
import { Router } from "express";

import {
  getTaxRules,
  getTaxRuleById,
  createTaxRuleController,
  updateTaxRuleController,
  activateTaxRuleVersionController,
  getTaxBrackets,
  getTaxBracketById,
  createTaxBracketController,
  updateTaxBracketController,
  deleteTaxBracketController,
  getTaxRuleVersions,
  getTaxRuleVersionById,
  createTaxRuleVersionController,
} from "../controllers/taxRule.controller.js";

import { checkJwt } from "../config/auth0.js";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { requireActiveAccount } from "../middleware/requireActiveAccount.js";

const router = Router();

// Protect all tax rule routes
router.use(checkJwt, requireActiveAccount, requireAdmin);

// Tax Rule Versions
router.get("/versions", getTaxRuleVersions);
router.get("/versions/:versionId", getTaxRuleVersionById);
router.post("/versions", createTaxRuleVersionController);

// Publish Tax Rule Version
router.patch(
  "/versions/:versionId/activate",
  activateTaxRuleVersionController
);

// Tax Rules
router.get("/", getTaxRules);
router.get("/:ruleId", getTaxRuleById);
router.post("/", createTaxRuleController);
router.put("/:ruleId", updateTaxRuleController);




// Tax Brackets
router.get("/:ruleId/brackets", getTaxBrackets);
router.get("/brackets/:bracketId", getTaxBracketById);
router.post("/brackets", createTaxBracketController);
router.put("/brackets/:bracketId", updateTaxBracketController);
router.delete("/brackets/:bracketId", deleteTaxBracketController);

export default router;

