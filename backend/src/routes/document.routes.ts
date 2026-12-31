
import { Router } from "express";

import { checkJwt } from "../config/auth0.js";
import { requireActiveAccount } from "../middleware/requireActiveAccount.js";
import {
  getDocumentsController,
  uploadDocumentController,
  viewDocumentController,
  downloadDocumentController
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

// Upload a document
router.post(
  "/",
  documentUpload.single("file"),
  validateDocumentContent,
  uploadDocumentController
);

// View a document
router.get("/:documentId/view", viewDocumentController);

// Download a document
router.get("/:documentId/download", downloadDocumentController);

export default router;
