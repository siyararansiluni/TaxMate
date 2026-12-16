
import type { Request, Response } from "express";

import {
  createIncomeRecord,
  getIncomeRecords,
  updateIncomeRecord,
  deleteIncomeRecord,
  IncomeServiceError,
} from "../services/income.service.js";

import {
  createIncomeSchema,
  updateIncomeSchema,
} from "../validators/income.validator.js";

// Common error handler
function handleIncomeError(
  res: Response,
  error: unknown,
  operation: string,
  fallbackMessage: string
) {
  console.error(`${operation} error:`, error);

  if (error instanceof IncomeServiceError) {
    return res.status(error.statusCode).json({
      status: "error",
      message: error.message,
    });
  }

  return res.status(500).json({
    status: "error",
    message: fallbackMessage,
  });
}

// GET income records
export async function getIncome(req: Request, res: Response) {
  try {
    const auth0UserId = req.auth?.payload.sub;

    if (typeof auth0UserId !== "string") {
      return res.status(401).json({
        status: "error",
        message: "Unauthorized",
      });
    }

    const records = await getIncomeRecords(auth0UserId);

    return res.status(200).json({
      status: "success",
      data: records,
    });
  } catch (error) {
    return handleIncomeError(
      res,
      error,
      "Get income",
      "Failed to retrieve income records"
    );
  }
}

// CREATE income record
export async function createIncome(req: Request, res: Response) {
  try {
    const auth0UserId = req.auth?.payload.sub;

    if (typeof auth0UserId !== "string") {
      return res.status(401).json({
        status: "error",
        message: "Unauthorized",
      });
    }

    const validation = createIncomeSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        status: "error",
        message: "Invalid income data",
        errors: validation.error.flatten(),
      });
    }

    const record = await createIncomeRecord(
      auth0UserId,
      validation.data
    );

    return res.status(201).json({
      status: "success",
      message: "Income record created successfully",
      data: record,
    });
  } catch (error) {
    return handleIncomeError(
      res,
      error,
      "Create income",
      "Failed to create income record"
    );
  }
}

// UPDATE income record
export async function updateIncome(req: Request, res: Response) {
  try {
    const auth0UserId = req.auth?.payload.sub;

    if (typeof auth0UserId !== "string") {
      return res.status(401).json({
        status: "error",
        message: "Unauthorized",
      });
    }

    const validation = updateIncomeSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        status: "error",
        message: "Invalid income data",
        errors: validation.error.flatten(),
      });
    }

    const incomeId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (typeof incomeId !== "string") {
      return res.status(400).json({
        status: "error",
        message: "Invalid income ID",
      });
    }

    const record = await updateIncomeRecord(
      auth0UserId,
      incomeId,
      validation.data
    );

    return res.status(200).json({
      status: "success",
      message: "Income record updated successfully",
      data: record,
    });
  } catch (error) {
    return handleIncomeError(
      res,
      error,
      "Update income",
      "Failed to update income record"
    );
  }
}

// DELETE income record
export async function deleteIncome(req: Request, res: Response) {
  try {
    const auth0UserId = req.auth?.payload.sub;

    if (typeof auth0UserId !== "string") {
      return res.status(401).json({
        status: "error",
        message: "Unauthorized",
      });
    }

    const incomeId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (typeof incomeId !== "string") {
      return res.status(400).json({
        status: "error",
        message: "Invalid income ID",
      });
    }

    await deleteIncomeRecord(auth0UserId, incomeId);

    return res.status(200).json({
      status: "success",
      message: "Income record deleted successfully",
    });
  } catch (error) {
    return handleIncomeError(
      res,
      error,
      "Delete income",
      "Failed to delete income record"
    );
  }
}
