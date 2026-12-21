import type { Request, Response } from "express";

import {
  completePasswordReset,
  getAuthenticatedUser,
  loginUser,
  registerAdvisor as registerAdvisorAccount,
  registerTaxpayer,
  requestPasswordReset,
  resendVerificationForEmail,
} from "../services/auth.service.js";

import {
  completePasswordResetSchema,
  forgotPasswordSchema,
  loginSchema,
  registerAdvisorSchema,
  registerSchema,
  resendVerificationSchema,
} from "../validators/auth.validator.js";

export async function register(req: Request, res: Response) {
  try {
    const validation = registerSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        status: "error",
        message: "Validation failed",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const result = await registerTaxpayer(validation.data);

    return res.status(201).json({
      status: "success",
      message: "Taxpayer registered successfully",
      data: result,
    });
  } catch (error) {
    console.error("Registration error:", error);

    const message =
      error instanceof Error ? error.message : "Registration failed";

    if (message === "An account with this email already exists") {
      return res.status(409).json({
        status: "error",
        code: "EMAIL_ALREADY_EXISTS",
        field: "email",
        message,
      });
    }

    if (message === "An account with this NIC already exists") {
      return res.status(409).json({
        status: "error",
        code: "NIC_ALREADY_EXISTS",
        field: "nic",
        message,
      });
    }

    if (
      message.includes("already exists") ||
      message.includes("already registered")
    ) {
      return res.status(409).json({
        status: "error",
        message,
      });
    }

    return res.status(500).json({
      status: "error",
      message: "Registration failed. Please try again.",
    });
  }
}

export async function registerAdvisor(req: Request, res: Response) {
  try {
    const validation = registerAdvisorSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        status: "error",
        message: "Validation failed",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const result = await registerAdvisorAccount(validation.data);

    return res.status(201).json({
      status: "success",
      message: "Advisor registered successfully",
      data: result,
    });
  } catch (error) {
    console.error("Advisor registration error:", error);

    const message =
      error instanceof Error ? error.message : "Registration failed";

    if (message === "An account with this email already exists") {
      return res.status(409).json({
        status: "error",
        code: "EMAIL_ALREADY_EXISTS",
        field: "email",
        message,
      });
    }

    if (message === "An advisor with this NIC already exists") {
      return res.status(409).json({
        status: "error",
        code: "NIC_ALREADY_EXISTS",
        field: "nic",
        message,
      });
    }

    if (
      message ===
      "An advisor with this registration number already exists"
    ) {
      return res.status(409).json({
        status: "error",
        code: "REGISTRATION_NUMBER_ALREADY_EXISTS",
        field: "registration_number",
        message,
      });
    }

    return res.status(500).json({
      status: "error",
      message: "Registration failed. Please try again.",
    });
  }
}

export async function login(req: Request, res: Response) {
  try {
    const validation = loginSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        status: "error",
        message: "Validation failed",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const result = await loginUser(validation.data);

    return res.status(200).json({
      status: "success",
      message: "Login successful",
      data: result,
    });
  } catch (error) {
    console.error("Login error:", error);

    const message = error instanceof Error ? error.message : "Login failed";

    if (
      message === "EMAIL_NOT_VERIFIED" ||
      /verify|verified/i.test(message)
    ) {
      return res.status(403).json({
        status: "error",
        message: "Please verify your email before signing in.",
      });
    }

    if (message.includes("User account not found")) {
      return res.status(404).json({
        status: "error",
        message: "No TaxMate account is associated with this login.",
      });
    }

    if (message.includes("Your account is not active")) {
      return res.status(403).json({
        status: "error",
        message: "Your account is not active.",
      });
    }

    if (
      message.includes("Authentication failed") ||
      message.includes("invalid_grant")
    ) {
      return res.status(401).json({
        status: "error",
        message: "Invalid email or password.",
      });
    }

    return res.status(500).json({
      status: "error",
      message: "Login failed , Account Deactivated or Deleted. Please contact admin support for assistance.",
    });
  }
}

export async function getMe(req: Request, res: Response) {
  try {
    const auth0UserId = req.auth?.payload.sub;

    if (typeof auth0UserId !== "string") {
      return res.status(401).json({
        status: "error",
        message: "Invalid authentication token",
      });
    }

    const user = await getAuthenticatedUser(auth0UserId);

    return res.status(200).json({
      status: "success",
      message: "User details retrieved successfully",
      data: user,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    if (message === "User account not found") {
      return res.status(404).json({
        status: "error",
        message,
      });
    }

    if (message === "Your account is not active") {
      return res.status(403).json({
        status: "error",
        message,
      });
    }

    console.error("Get user error:", error);

    return res.status(500).json({
      status: "error",
      message: "Failed to retrieve user details",
    });
  }
}

export async function resendVerification(req: Request, res: Response) {
  const validation = resendVerificationSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      status: "error",
      message: "Please provide a valid email address.",
    });
  }

  try {
    await resendVerificationForEmail(validation.data.email);

    return res.status(202).json({
      status: "success",
      message:
        "If an unverified account exists for that email, a verification email will be sent.",
    });
  } catch (error) {
    console.error("Resend verification error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to resend the verification email. Please try again.",
    });
  }
}

export async function forgotPassword(req: Request, res: Response) {
  const validation = forgotPasswordSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      status: "error",
      message: "Please provide a valid email address.",
    });
  }

  try {
    await requestPasswordReset(validation.data.email);

    return res.status(202).json({
      status: "success",
      message:
        "If your account exists, check your inbox for reset instructions.",
    });
  } catch (error) {
    console.error("Password reset request error:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to request a password reset. Please try again.",
    });
  }
}

export async function completePasswordResetController(
  req: Request,
  res: Response
) {
  const validation = completePasswordResetSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      status: "error",
      message: "Invalid reset request or password.",
    });
  }

  try {
    await completePasswordReset(
      validation.data.token,
      validation.data.password
    );

    return res.status(200).json({
      status: "success",
      message: "Password reset successfully.",
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "INVALID_PASSWORD_RESET_TOKEN"
    ) {
      return res.status(400).json({
        status: "error",
        message: "This reset link is invalid or expired.",
      });
    }

    if (
      error instanceof Error &&
      error.message === "PASSWORD_POLICY_REJECTED"
    ) {
      return res.status(400).json({
        status: "error",
        message: "Choose a password that meets the password requirements.",
      });
    }

    console.error("Password reset completion failed:", error);

    return res.status(500).json({
      status: "error",
      message: "Unable to reset the password.",
    });
  }
}