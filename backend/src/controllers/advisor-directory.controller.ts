import type { Request, Response } from "express";
import { z } from "zod";
import {
  findDirectoryAdvisor,
  listDirectoryAdvisors,
} from "../services/advisor-directory.service.js";

export async function getDirectoryAdvisors(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const advisors = await listDirectoryAdvisors();
    res.status(200).json({ status: "success", data: advisors });
  } catch (error) {
    console.error("Get advisor directory error:", error);
    res.status(500).json({
      status: "error",
      message: "Failed to retrieve advisors",
    });
  }
}

export async function getDirectoryAdvisor(
  req: Request,
  res: Response
): Promise<void> {
  const validation = z.string().uuid().safeParse(req.params.advisorId);

  if (!validation.success) {
    res.status(400).json({
      status: "error",
      message: "A valid advisor ID is required",
    });
    return;
  }

  try {
    const advisor = await findDirectoryAdvisor(validation.data);

    if (!advisor) {
      res.status(404).json({
        status: "error",
        message: "Advisor not found",
      });
      return;
    }

    res.status(200).json({ status: "success", data: advisor });
  } catch (error) {
    console.error("Get directory advisor error:", error);
    res.status(500).json({
      status: "error",
      message: "Failed to retrieve advisor",
    });
  }
}