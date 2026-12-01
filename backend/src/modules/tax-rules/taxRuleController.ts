
import { Request, Response } from "express";

import {
  getAllTaxRules,
  getTaxRuleById,
  createTaxRule,
  updateTaxRule,
  deleteTaxRule,
} from "./taxRuleService";
// Get all tax rules
export const getAllTaxRulesController = async (
  req: Request,
  res: Response
) => {
  try {
    const taxRules = await getAllTaxRules();

    res.status(200).json({
      success: true,
      message: "Tax rules retrieved successfully",
      data: taxRules,
    });
  } catch (error) {
    console.error("Error retrieving tax rules:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve tax rules",
    });
  }
};

// Get tax rule by ID
export const getTaxRuleByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const taxRule = await getTaxRuleById(String(req.params.id));

    if (!taxRule) {
      res.status(404).json({
        success: false,
        message: "Tax rule not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Tax rule retrieved successfully",
      data: taxRule,
    });
  } catch (error) {
    console.error("Error retrieving tax rule:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve tax rule",
    });
  }
};

// Create a new tax rule
export const createTaxRuleController = async (
  req: Request,
  res: Response
) => {
  try {
    const { version_id, rule_name, rule_type, description } = req.body;

    if (!version_id || !rule_name || !rule_type) {
      res.status(400).json({
        success: false,
        message: "version_id, rule_name and rule_type are required",
      });
      return;
    }

    const newTaxRule = await createTaxRule({
      version_id,
      rule_name,
      rule_type,
      description,
    });

    res.status(201).json({
      success: true,
      message: "Tax rule created successfully",
      data: newTaxRule,
    });
  } catch (error) {
    console.error("Error creating tax rule:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create tax rule",
    });
  }
};

export const updateTaxRuleController = async (
  req: Request,
  res: Response
) => {
  try {
    const { rule_name, rule_type, description } = req.body;

    if (
      rule_name === undefined &&
      rule_type === undefined &&
      description === undefined
    ) {
      res.status(400).json({
        success: false,
        message: "At least one field is required to update",
      });
      return;
    }

    const updatedTaxRule = await updateTaxRule(
      String(req.params.id),
      { rule_name, rule_type, description }
    );

    res.status(200).json({
      success: true,
      message: "Tax rule updated successfully",
      data: updatedTaxRule,
    });
  } catch (error) {
    console.error("Error updating tax rule:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update tax rule",
    });
  }
};
// Delete tax rule
export const deleteTaxRuleController = async (
  req: Request,
  res: Response
) => {
  try {
    const result = await deleteTaxRule(String(req.params.id));

    if (result.status === "NOT_FOUND") {
      res.status(404).json({
        success: false,
        message: "Tax rule not found",
      });
      return;
    }

    if (result.status === "PROTECTED_VERSION") {
      res.status(403).json({
        success: false,
        message: "Cannot delete a rule from a non-draft version",
      });
      return;
    }

    if (result.status === "IN_USE") {
      res.status(409).json({
        success: false,
        message: "Cannot delete a tax rule used in calculations",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Tax rule deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting tax rule:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete tax rule",
    });
  }
};