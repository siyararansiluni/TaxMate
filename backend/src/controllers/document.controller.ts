
import type { Request, Response } from "express";
import { getDocumentsForUser } from "../services/document.service.js";

export async function getDocumentsController(
  req: Request,
  res: Response
): Promise<void> {
  const auth0UserId = req.auth?.payload.sub;

  if (typeof auth0UserId !== "string") {
    res.status(401).json({
      status: "error",
      message: "Invalid authentication token",
    });
    return;
  }

  try {
    const taxYear =
      typeof req.query.taxYear === "string"
        ? req.query.taxYear
        : undefined;

    const category =
      typeof req.query.category === "string"
        ? req.query.category
        : undefined;

    const search =
      typeof req.query.search === "string"
        ? req.query.search
        : undefined;

    const documents = await getDocumentsForUser(auth0UserId, {
      taxYear,
      category,
      search,
    });

    res.status(200).json({
      status: "success",
      message: "Documents retrieved successfully",
      data: documents.map((document) => ({
        document_id: document.document_id,
        file_name: document.file_name,
        file_type: document.file_type,
        file_size: document.file_size.toString(),
        uploaded_at: document.uploaded_at,
        document_category: document.document_category,
        tax_period_id: document.tax_period_id,
        tax_year: document.tax_periods?.period_name ?? null,
      })),
    });
  } catch (error) {
    console.error("Get documents error:", error);

    res.status(500).json({
      status: "error",
      message: "Failed to retrieve documents",
    });
  }
}
