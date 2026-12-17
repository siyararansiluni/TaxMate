
import type { Request, Response } from "express";
import {
  getActiveTaxPeriods,
  getAllTaxPeriods,
} from "../services/taxPeriod.service.js";

export async function getActiveTaxPeriodsController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const taxPeriods = await getActiveTaxPeriods();

    res.status(200).json({
      status: "success",
      message: "Active tax periods retrieved successfully",
      data: taxPeriods,
    });
  } catch (error) {
    console.error("Get active tax periods error:", error);

    res.status(500).json({
      status: "error",
      message: "Failed to retrieve active tax periods",
    });
  }
}

export async function getAllTaxPeriodsController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const taxPeriods = await getAllTaxPeriods();

    res.status(200).json({
      status: "success",
      message: "Tax periods retrieved successfully",
      data: taxPeriods,
    });
  } catch (error) {
    console.error("Get all tax periods error:", error);

    res.status(500).json({
      status: "error",
      message: "Failed to retrieve tax periods",
    });
  }
}
