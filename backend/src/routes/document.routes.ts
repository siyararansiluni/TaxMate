import { Router } from "express";

import { getDocuments } from "../controllers/document.controller.js";
import { checkJwt } from "../config/auth0.js";

const router = Router();

router.get("/", checkJwt, getDocuments);

export default router;