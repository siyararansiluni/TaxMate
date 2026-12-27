import type { Request, Response } from "express";
import { z } from "zod";

import {
  deleteAdminUserById,
  findAdminUserById,
  getAdminDashboardStats,
  listAdminUsers,
  setAdminUserStatus,
  listPendingAdvisorApplications,
} from "../services/admin.service.js";

const userIdSchema = z.string().uuid();
const userStatusSchema = z.enum(["ACTIVE", "DEACTIVATED"]);

function isUserNotFoundError(error: unknown): boolean {
  return error instanceof Error && error.message === "USER_NOT_FOUND";
}

function isAdminUserActionNotAllowed(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message === "ADMIN_USER_ACTION_NOT_ALLOWED"
  );
}

function sendUserNotFound(res: Response): void {
  res.status(404).json({
    status: "error",
    message: "User not found",
  });
}

function sendAdminActionForbidden(res: Response): void {
  res.status(403).json({
    status: "error",
    message: "Admin accounts cannot be managed here",
  });
}

export async function getAdminUsers(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const users = await listAdminUsers();

    res.status(200).json({
      status: "success",
      message: "Users retrieved successfully",
      data: users,
    });
  } catch (error) {
    console.error("Get admin users error:", error);

    res.status(500).json({
      status: "error",
      message: "Failed to retrieve users",
    });
  }
}

export async function getAdminUserById(
  req: Request,
  res: Response
): Promise<void> {
  const validation = userIdSchema.safeParse(req.params.userId);

  if (!validation.success) {
    res.status(400).json({
      status: "error",
      message: "A valid user ID is required",
    });
    return;
  }

  try {
    const user = await findAdminUserById(validation.data);

    if (!user || user.account_status === "DELETED") {
      sendUserNotFound(res);
      return;
    }

    res.status(200).json({
      status: "success",
      message: "User retrieved successfully",
      data: user,
    });
  } catch (error) {
    console.error("Get admin user error:", error);

    res.status(500).json({
      status: "error",
      message: "Failed to retrieve user",
    });
  }
}

export async function getAdminDashboard(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const stats = await getAdminDashboardStats();

    res.status(200).json({
      status: "success",
      message: "Dashboard stats retrieved successfully",
      data: stats,
    });
  } catch (error) {
    console.error("Get admin dashboard error:", error);

    res.status(500).json({
      status: "error",
      message: "Failed to retrieve dashboard stats",
    });
  }
}

export async function updateAdminUserStatus(
  req: Request,
  res: Response
): Promise<void> {
  const userIdValidation = userIdSchema.safeParse(req.params.userId);
  const statusValidation = userStatusSchema.safeParse(req.body?.status);

  if (!userIdValidation.success) {
    res.status(400).json({
      status: "error",
      message: "A valid user ID is required",
    });
    return;
  }

  if (!statusValidation.success) {
    res.status(400).json({
      status: "error",
      message: "Status must be ACTIVE or DEACTIVATED",
    });
    return;
  }

  try {
    const user = await findAdminUserById(userIdValidation.data);

    if (!user || user.account_status === "DELETED") {
      sendUserNotFound(res);
      return;
    }

    const updatedUser = await setAdminUserStatus(
      userIdValidation.data,
      statusValidation.data
    );

    res.status(200).json({
      status: "success",
      message:
        statusValidation.data === "ACTIVE"
          ? "User activated successfully"
          : "User deactivated successfully",
      data: updatedUser,
    });
  } catch (error) {
    if (isUserNotFoundError(error)) {
      sendUserNotFound(res);
      return;
    }

    if (isAdminUserActionNotAllowed(error)) {
      sendAdminActionForbidden(res);
      return;
    }

    console.error("Update admin user status error:", error);

    res.status(500).json({
      status: "error",
      message: "Failed to update user status",
    });
  }
}

export async function deleteAdminUser(
  req: Request,
  res: Response
): Promise<void> {
  const validation = userIdSchema.safeParse(req.params.userId);

  if (!validation.success) {
    res.status(400).json({
      status: "error",
      message: "A valid user ID is required",
    });
    return;
  }

  try {
    const user = await findAdminUserById(validation.data);

    if (!user) {
      sendUserNotFound(res);
      return;
    }

    // Allow retries for users already marked DELETED.
    await deleteAdminUserById(validation.data);

    res.status(200).json({
      status: "success",
      message: "User and related data deleted successfully",
    });
  } catch (error) {
    if (isUserNotFoundError(error)) {
      sendUserNotFound(res);
      return;
    }

    if (isAdminUserActionNotAllowed(error)) {
      sendAdminActionForbidden(res);
      return;
    }

    console.error("Delete admin user error:", error);

    res.status(500).json({
  status: "error",
  message: "Failed to delete user",
  ...(process.env.NODE_ENV === "development"
    ? {
        debug:
          error instanceof Error ? error.message : String(error),
      }
    : {}),
});
  }
}
export async function getPendingAdvisorApplications(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const applications = await listPendingAdvisorApplications();
    res.status(200).json({
      status: "success",
      message: "Pending advisor applications retrieved successfully",
      data: applications,
    });
  } catch (error) {
    console.error("Get pending advisor applications error:", error);
    res.status(500).json({
      status: "error",
      message: "Failed to retrieve pending advisor applications",
    });
  }
}