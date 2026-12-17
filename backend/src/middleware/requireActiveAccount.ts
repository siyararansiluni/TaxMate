import type { NextFunction, Request, Response } from "express";

import { prisma } from "../config/database.js";

export async function requireActiveAccount(
  req: Request,
  res: Response,
  next: NextFunction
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
    const user = await prisma.users.findUnique({
      where: { auth0_user_id: auth0UserId },
      select: { account_status: true },
    });

    if (!user || user.account_status !== "ACTIVE") {
      res.status(403).json({
        status: "error",
        message: "Your account is not active",
      });
      return;
    }

    next();
  } catch (error) {
    console.error("Active account check error:", error);

    res.status(500).json({
      status: "error",
      message: "Unable to verify account status",
    });
  }
}