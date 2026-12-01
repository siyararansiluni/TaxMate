
import { Router } from "express";
import {
  getIncome,
  createIncome,
} from "../controllers/income.controller.js";

const router = Router();

router.get("/", getIncome);
router.post("/", createIncome);

export default router;
