
import type { Request, Response } from "express";
import {
  getDocumentsForUser,
  uploadDocumentForUser,
  getDocumentFileForUser,
} from "../services/document.service.js";

type UploadedFile = {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
};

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

export async function uploadDocumentController(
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
    const uploadedFile = (
      req as Request & { file?: UploadedFile }
    ).file;

    if (!uploadedFile) {
      res.status(400).json({
        status: "error",
        message: "Please select a file to upload",
      });
      return;
    }

    const fileName = uploadedFile.originalname
  .replace(/\\/g, "/")
  .split("/")
  .pop()
  ?.trim();

if (!fileName || fileName.length > 255) {
  res.status(400).json({
    status: "error",
    message: "File name must be between 1 and 255 characters",
  });
  return;
}

    const category = req.body.category;
    const taxPeriodId = req.body.taxPeriodId;

    if (typeof category !== "string" || !category.trim()) {
      res.status(400).json({
        status: "error",
        message: "Document category is required",
      });
      return;
    }

    if (
  typeof taxPeriodId !== "string" ||
  !taxPeriodId.trim()
) {
  res.status(400).json({
    status: "error",
    message: "Tax period is required",
  });
  return;
}

    const document = await uploadDocumentForUser({
      auth0UserId,
      fileName,
      fileType: uploadedFile.mimetype,
      fileBuffer: uploadedFile.buffer,
      category: category.trim(),
      taxPeriodId,
      });

    res.status(201).json({
      status: "success",
      message: "Document uploaded successfully",
      data: document,
    });
  } catch (error) {
    console.error("Upload document error:", error);

    const message =
      error instanceof Error ? error.message : "";

    if (
      message === "Only PDF, JPG and PNG files are allowed" ||
      message === "Invalid document category" ||
      message === "File must be between 1 byte and 5 MB" ||
      message === "Invalid tax period"
    ) {
      res.status(400).json({
        status: "error",
        message,
      });
      return;
    }

    if (message === "Taxpayer profile not found") {
      res.status(404).json({
        status: "error",
        message,
      });
      return;
    }

    res.status(500).json({
      status: "error",
      message: "Failed to upload document",
    });
  }
}

export async function viewDocumentController(
  req: Request,
  res: Response
): Promise<void> {
  await sendDocumentFile(req, res, "inline");
}

export async function downloadDocumentController(
  req: Request,
  res: Response
): Promise<void> {
  await sendDocumentFile(req, res, "attachment");
}

async function sendDocumentFile(
  req: Request,
  res: Response,
  disposition: "inline" | "attachment"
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
    const documentId = req.params.documentId;

    if (typeof documentId !== "string" || !documentId.trim()) {
      res.status(400).json({
        status: "error",
        message: "Invalid document ID",
      });
      return;
    }

    const document = await getDocumentFileForUser(
      auth0UserId,
      documentId
    );

    const safeFileName = document.fileName.replace(/[\r\n"]/g, "_");

    res.setHeader("Content-Type", document.fileType);
    res.setHeader(
      "Content-Disposition",
      `${disposition}; filename="${safeFileName}"; filename*=UTF-8''${encodeURIComponent(document.fileName)}`
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, no-store");

    res.status(200).send(document.fileBuffer);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    if (
      message === "Document not found" ||
      message === "Document file not found"
    ) {
      res.status(404).json({
        status: "error",
        message: "Document not found",
      });
      return;
    }

    if (message === "Taxpayer profile not found") {
      res.status(404).json({
        status: "error",
        message,
      });
      return;
    }

    console.error("Get document file error:", error);

    res.status(500).json({
      status: "error",
      message: "Failed to retrieve document file",
    });
  }
}