
import type { Request, Response } from "express";
import { z } from "zod";

import {
  listTaxRules,
  findTaxRuleById,
  createTaxRule,
  updateTaxRule,
  activateTaxRuleVersion,
  listTaxBrackets,
  findTaxBracketById,
  createTaxBracket,
  updateTaxBracket,
  deleteTaxBracket,
  listTaxRuleVersions,
  findTaxRuleVersionById,
  createTaxRuleVersion,
} from "../services/taxRule.service.js";

const uuidSchema = z.string().uuid();

const createTaxRuleVersionSchema = z.object({
  tax_period_id: uuidSchema,
});

// CREATE TAX RULE VALIDATION
const createTaxRuleSchema = z.object({
  version_id: uuidSchema,
  rule_name: z.string().trim().min(1).max(150),
  rule_type: z.string().trim().min(1).max(50),
  description: z.string().optional(),
});

// UPDATE TAX RULE VALIDATION
const updateTaxRuleSchema = z
  .object({
    rule_name: z.string().trim().min(1).max(150).optional(),
    rule_type: z.string().trim().min(1).max(50).optional(),
    description: z.string().optional(),
  })
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    { message: "At least one field is required for update" }
  );

// CREATE TAX BRACKET VALIDATION
const createTaxBracketSchema = z
  .object({
    rule_id: uuidSchema,
    lower_limit: z.number().nonnegative(),
    upper_limit: z.number().nonnegative().nullable().optional(),
    tax_rate: z.number().min(0).max(100),
  })
  .refine(
    (data) =>
      data.upper_limit == null ||
      data.upper_limit > data.lower_limit,
    {
      message: "Upper limit must be greater than lower limit",
      path: ["upper_limit"],
    }
  );

// UPDATE TAX BRACKET VALIDATION
const updateTaxBracketSchema = z
  .object({
    lower_limit: z.number().nonnegative().optional(),
    upper_limit: z.number().nonnegative().nullable().optional(),
    tax_rate: z.number().min(0).max(100).optional(),
  })
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    { message: "At least one field is required for update" }
  );

// COMMON ERROR HANDLER
function sendError(
  res: Response,
  error: unknown,
  fallback: string
): void {
  const message =
    error instanceof Error ? error.message : fallback;

  console.error(fallback, error);

  // 404 NOT FOUND
  if (
    message === "Tax rule not found" ||
    message === "Tax bracket not found" ||
    message === "Tax rule version not found"
  ) {
    res.status(404).json({
      status: "error",
      message,
    });
    return;
  }

  // 409 CONFLICT
  if (
    message === "Only DRAFT tax rules can be modified" ||
    message === "Only DRAFT versions can be activated"
  ) {
    res.status(409).json({
      status: "error",
      message,
    });
    return;
  }

  // 400 BAD REQUEST
  if (
    message === "Upper limit must be greater than lower limit" ||
    message === "Tax bracket overlaps with an existing bracket" ||
    message === "At least one tax rule is required before publishing"
  ) {
    res.status(400).json({
      status: "error",
      message,
    });
    return;
  }

  // 500 INTERNAL SERVER ERROR
  res.status(500).json({
    status: "error",
    message: fallback,
  });
}

// GET ALL TAX RULES
export async function getTaxRules(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const taxRules = await listTaxRules();

    res.status(200).json({
      status: "success",
      message: "Tax rules retrieved successfully",
      data: taxRules,
    });
  } catch (error) {
    sendError(res, error, "Failed to retrieve tax rules");
  }
}

// GET ALL TAX RULE VERSIONS
export async function getTaxRuleVersions(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const versions = await listTaxRuleVersions();

    res.status(200).json({
      status: "success",
      message: "Tax rule versions retrieved successfully",
      data: versions,
    });
  } catch (error) {
    sendError(res, error, "Failed to retrieve tax rule versions");
  }
}

// GET TAX RULE VERSION BY ID
export async function getTaxRuleVersionById(
  req: Request,
  res: Response
): Promise<void> {
  const validation = uuidSchema.safeParse(req.params.versionId);

  if (!validation.success) {
    res.status(400).json({
      status: "error",
      message: "A valid tax rule version ID is required",
    });
    return;
  }

  try {
    const version = await findTaxRuleVersionById(validation.data);

    if (!version) {
      res.status(404).json({
        status: "error",
        message: "Tax rule version not found",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      message: "Tax rule version retrieved successfully",
      data: version,
    });
  } catch (error) {
    sendError(res, error, "Failed to retrieve tax rule version");
  }
}
// CREATE DRAFT TAX RULE VERSION
export async function createTaxRuleVersionController(
  req: Request,
  res: Response
): Promise<void> {
  const validation = createTaxRuleVersionSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      status: "error",
      message: "Invalid tax rule version data",
      errors: validation.error.issues,
    });
    return;
  }

  try {
    const version = await createTaxRuleVersion(validation.data);

    res.status(201).json({
      status: "success",
      message: "Draft tax rule version created successfully",
      data: version,
    });
  } catch (error) {
    sendError(res, error, "Failed to create tax rule version");
  }
}

// GET TAX RULE BY ID
export async function getTaxRuleById(
  req: Request,
  res: Response
): Promise<void> {
  const validation = uuidSchema.safeParse(req.params.ruleId);

  if (!validation.success) {
    res.status(400).json({
      status: "error",
      message: "A valid tax rule ID is required",
    });
    return;
  }

  try {
    const taxRule = await findTaxRuleById(validation.data);

    if (!taxRule) {
      res.status(404).json({
        status: "error",
        message: "Tax rule not found",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      message: "Tax rule retrieved successfully",
      data: taxRule,
    });
  } catch (error) {
    sendError(res, error, "Failed to retrieve tax rule");
  }
}

// CREATE TAX RULE
export async function createTaxRuleController(
  req: Request,
  res: Response
): Promise<void> {
  const validation = createTaxRuleSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      status: "error",
      message: "Invalid tax rule data",
      errors: validation.error.issues,
    });
    return;
  }

  try {
    const taxRule = await createTaxRule(validation.data);

    res.status(201).json({
      status: "success",
      message: "Tax rule created successfully",
      data: taxRule,
    });
  } catch (error) {
    sendError(res, error, "Failed to create tax rule");
  }
}

// UPDATE TAX RULE
export async function updateTaxRuleController(
  req: Request,
  res: Response
): Promise<void> {
  const idValidation = uuidSchema.safeParse(req.params.ruleId);

  if (!idValidation.success) {
    res.status(400).json({
      status: "error",
      message: "A valid tax rule ID is required",
    });
    return;
  }

  const validation = updateTaxRuleSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      status: "error",
      message: "Invalid tax rule update data",
      errors: validation.error.issues,
    });
    return;
  }

  try {
    const updatedTaxRule = await updateTaxRule(
      idValidation.data,
      validation.data
    );

    res.status(200).json({
      status: "success",
      message: "Tax rule updated successfully",
      data: updatedTaxRule,
    });
  } catch (error) {
    sendError(res, error, "Failed to update tax rule");
  }
}

// PUBLISH TAX RULE VERSION
export async function activateTaxRuleVersionController(
  req: Request,
  res: Response
): Promise<void> {
  const validation = uuidSchema.safeParse(req.params.versionId);

  if (!validation.success) {
    res.status(400).json({
      status: "error",
      message: "A valid tax rule version ID is required",
    });
    return;
  }

  try {
    const publishedVersion = await activateTaxRuleVersion(
      validation.data
    );

    if (!publishedVersion) {
      res.status(404).json({
        status: "error",
        message: "Tax rule version not found",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      message: "Tax rule version published successfully",
      data: publishedVersion,
    });
  } catch (error) {
    sendError(
      res,
      error,
      "Failed to publish tax rule version"
    );
  }
}

// GET TAX BRACKETS FOR A TAX RULE
export async function getTaxBrackets(
  req: Request,
  res: Response
): Promise<void> {
  const validation = uuidSchema.safeParse(req.params.ruleId);

  if (!validation.success) {
    res.status(400).json({
      status: "error",
      message: "A valid tax rule ID is required",
    });
    return;
  }

  try {
    const brackets = await listTaxBrackets(validation.data);

    res.status(200).json({
      status: "success",
      message: "Tax brackets retrieved successfully",
      data: brackets,
    });
  } catch (error) {
    sendError(res, error, "Failed to retrieve tax brackets");
  }
}

// GET TAX BRACKET BY ID
export async function getTaxBracketById(
  req: Request,
  res: Response
): Promise<void> {
  const validation = uuidSchema.safeParse(req.params.bracketId);

  if (!validation.success) {
    res.status(400).json({
      status: "error",
      message: "A valid tax bracket ID is required",
    });
    return;
  }

  try {
    const bracket = await findTaxBracketById(validation.data);

    if (!bracket) {
      res.status(404).json({
        status: "error",
        message: "Tax bracket not found",
      });
      return;
    }

    res.status(200).json({
      status: "success",
      message: "Tax bracket retrieved successfully",
      data: bracket,
    });
  } catch (error) {
    sendError(res, error, "Failed to retrieve tax bracket");
  }
}

// CREATE TAX BRACKET
export async function createTaxBracketController(
  req: Request,
  res: Response
): Promise<void> {
  const validation = createTaxBracketSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      status: "error",
      message: "Invalid tax bracket data",
      errors: validation.error.issues,
    });
    return;
  }

  try {
    const bracket = await createTaxBracket(validation.data);

    res.status(201).json({
      status: "success",
      message: "Tax bracket created successfully",
      data: bracket,
    });
  } catch (error) {
    sendError(res, error, "Failed to create tax bracket");
  }
}

// UPDATE TAX BRACKET
export async function updateTaxBracketController(
  req: Request,
  res: Response
): Promise<void> {
  const idValidation = uuidSchema.safeParse(req.params.bracketId);

  if (!idValidation.success) {
    res.status(400).json({
      status: "error",
      message: "A valid tax bracket ID is required",
    });
    return;
  }

  const validation = updateTaxBracketSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      status: "error",
      message: "Invalid tax bracket update data",
      errors: validation.error.issues,
    });
    return;
  }

  try {
    const bracket = await updateTaxBracket(
      idValidation.data,
      validation.data
    );

    res.status(200).json({
      status: "success",
      message: "Tax bracket updated successfully",
      data: bracket,
    });
  } catch (error) {
    sendError(res, error, "Failed to update tax bracket");
  }
}

// DELETE TAX BRACKET
export async function deleteTaxBracketController(
  req: Request,
  res: Response
): Promise<void> {
  const validation = uuidSchema.safeParse(req.params.bracketId);

  if (!validation.success) {
    res.status(400).json({
      status: "error",
      message: "A valid tax bracket ID is required",
    });
    return;
  }

  try {
    await deleteTaxBracket(validation.data);

    res.status(200).json({
      status: "success",
      message: "Tax bracket deleted successfully",
    });
  } catch (error) {
    sendError(res, error, "Failed to delete tax bracket");
  }
}
