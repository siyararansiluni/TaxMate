
import { Router } from "express";

import {
  getAllTaxRulesController,
  getTaxRuleByIdController,
  createTaxRuleController,
  updateTaxRuleController,
  deleteTaxRuleController,
} from "./taxRuleController";
const router = Router();

// GET all tax rules
router.get("/", getAllTaxRulesController);

// GET tax rule by ID
router.get("/:id", getTaxRuleByIdController);

// POST create a new tax rule
router.post("/", createTaxRuleController);

// PUT update an existing tax rule
router.put("/:id", updateTaxRuleController);

// DELETE tax rule
router.delete("/:id", deleteTaxRuleController);

export default router;