
import type { Request, Response } from "express";

import {
  createIncomeRecord,
  getIncomeRecords,
  updateIncomeRecord,
  deleteIncomeRecord,
} from "../services/income.service.js";

import {
  createIncomeSchema,
  updateIncomeSchema,
} from "../validators/income.validator.js";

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
    console.error("Get income error:", error);

    return res.status(500).json({
      status: "error",
      message: error instanceof Error
        ? error.message
        : "Failed to retrieve income records",
    });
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
    console.error("Create income error:", error);

    return res.status(400).json({
      status: "error",
      message: error instanceof Error
        ? error.message
        : "Failed to create income record",
    });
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
    console.error("Update income error:", error);

    const message = error instanceof Error
      ? error.message
      : "Failed to update income record";

    return res.status(
      message === "Income record not found" ? 404 : 400
    ).json({
      status: "error",
      message,
    });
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
    console.error("Delete income error:", error);

    const message = error instanceof Error
      ? error.message
      : "Failed to delete income record";

    return res.status(
      message === "Income record not found" ? 404 : 400
    ).json({
      status: "error",
      message,
    });
  }
}
