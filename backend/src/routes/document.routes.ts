import { Router } from "express";

import { checkJwt } from "../config/auth0.js";
import { getDocumentsController } from "../controllers/document.controller.js";
import { requireActiveAccount } from "../middleware/requireActiveAccount.js";

const router = Router();

router.use(checkJwt, requireActiveAccount);



// Get logged-in taxpayer's documents
router.get("/", getDocumentsController);

export default router;