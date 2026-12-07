import type { Request, Response } from "express";

import { getDocumentsForUser } from "../services/document.service.js";

export async function getDocuments(req: Request, res: Response) {
  try {
    const auth0UserId = req.auth?.payload.sub;

    if (typeof auth0UserId !== "string") {
      return res.status(401).json({
        status: "error",
        message: "Invalid authentication token",
      });
    }

   const documents = await getDocumentsForUser(auth0UserId);

const formattedDocuments = documents.map((doc) => ({
  ...doc,
  file_size: Number(doc.file_size),
}));
    return res.status(200).json({
      status: "success",
      message: "Documents retrieved successfully",
      data: formattedDocuments,
    });
  } catch (error) {
    console.error("Get documents error:", error);

    const message =
      error instanceof Error ? error.message : "Failed to retrieve documents";

    if (message === "Taxpayer profile not found") {
      return res.status(404).json({
        status: "error",
        message,
      });
    }

    return res.status(500).json({
      status: "error",
      message: "Failed to retrieve documents",
    });
  }
}