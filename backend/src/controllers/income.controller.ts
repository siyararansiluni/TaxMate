
import type { Request, Response } from "express";
import {
  createIncomeRecord,
  getIncomeRecords,
} from "../services/income.services.js";
import {
  createIncomeSchema,
} from "../validators/income.validators.js";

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
      message: error instanceof Error ? error.message : "Failed to retrieve income records",
    });
  }
}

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
      message: error instanceof Error ? error.message : "Failed to create income record",
    });
  }
}
