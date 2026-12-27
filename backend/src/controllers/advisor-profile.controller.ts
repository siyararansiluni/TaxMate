import type { Request, Response } from "express";
import {
  getAdvisorProfile,
  updateAdvisorProfile,
} from "../services/advisor-profile.service.js";
import { advisorProfileUpdateSchema } from "../validators/advisor-profile.validator.js";

export async function getMyAdvisorProfile(req: Request, res: Response) {
  const auth0UserId = req.auth?.payload.sub;

  if (typeof auth0UserId !== "string") {
    res.status(401).json({ status: "error", message: "Invalid authentication token" });
    return;
  }

  try {
    const profile = await getAdvisorProfile(auth0UserId);
    res.status(200).json({ status: "success", data: profile });
  } catch (error) {
    if (error instanceof Error && error.message === "Advisor profile not found") {
      res.status(404).json({ status: "error", message: error.message });
      return;
    }

    console.error("Get advisor profile error:", error);
    res.status(500).json({ status: "error", message: "Failed to retrieve profile" });
  }
}

export async function patchMyAdvisorProfile(req: Request, res: Response) {
  const auth0UserId = req.auth?.payload.sub;

  if (typeof auth0UserId !== "string") {
    res.status(401).json({ status: "error", message: "Invalid authentication token" });
    return;
  }

  const validation = advisorProfileUpdateSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      status: "error",
      message: "Invalid profile details",
      errors: validation.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const profile = await updateAdvisorProfile(auth0UserId, validation.data);
    res.status(200).json({
      status: "success",
      message: "Profile updated successfully",
      data: profile,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Advisor profile not found") {
      res.status(404).json({ status: "error", message: error.message });
      return;
    }

    console.error("Update advisor profile error:", error);
    res.status(500).json({ status: "error", message: "Failed to update profile" });
  }
}