import { Router } from "express";

import { checkJwt } from "../config/auth0.js";
import { getDocumentsController } from "../controllers/document.controller.js";

const router = Router();

// Protect document routes with Auth0 authentication
router.use(checkJwt);

// Get logged-in taxpayer's documents
router.get("/", getDocumentsController);

export default router;