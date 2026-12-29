
import { Router } from "express";

import { checkJwt } from "../config/auth0.js";
import { requireActiveAccount } from "../middleware/requireActiveAccount.js";
import {
  getDocumentsController,
  uploadDocumentController,
  getDocumentFileController,
  deleteDocumentController,
} from "../controllers/document.controller.js";
import {
  documentUpload,
  validateDocumentContent,
} from "../middleware/document-upload.js";

const router = Router();

// Protect document routes with Auth0 authentication and active account validation
router.use(checkJwt, requireActiveAccount);

// Get logged-in taxpayer's documents
router.get("/", getDocumentsController);

// Get the actual uploaded document file
router.get("/:documentId/file", getDocumentFileController);

// Permanently delete an uploaded document
router.delete("/:documentId", deleteDocumentController);

// Upload a document
router.post(
  "/",
  documentUpload.single("file"),
  validateDocumentContent,
  uploadDocumentController
);

export default router;
