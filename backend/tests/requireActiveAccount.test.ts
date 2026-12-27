
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Request, Response, NextFunction } from "express";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    users: {
      findUnique: vi.fn(),
    },
  },
}));

vi.mock("../src/config/database.js", () => ({
  prisma: mockPrisma,
}));

import { requireActiveAccount } from "../src/middleware/requireActiveAccount.js";

describe("Require active account middleware", () => {
  let req: Request;
  let res: Response;
  let next: NextFunction;

  beforeEach(() => {
    vi.clearAllMocks();

    req = {
      auth: {
        payload: {
          sub: "test-user",
        },
      },
    } as unknown as Request;

    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;

    next = vi.fn();
  });

  it("should reject requests without an authenticated user ID", async () => {
    req = {
      auth: {
        payload: {},
      },
    } as unknown as Request;

    await requireActiveAccount(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      status: "error",
      message: "Invalid authentication token",
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("should reject users who do not exist", async () => {
    mockPrisma.users.findUnique.mockResolvedValue(null);

    await requireActiveAccount(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("should reject deactivated accounts", async () => {
    mockPrisma.users.findUnique.mockResolvedValue({
      account_status: "DEACTIVATED",
    });

    await requireActiveAccount(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      status: "error",
      message: "Your account is not active",
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("should reject pending accounts", async () => {
    mockPrisma.users.findUnique.mockResolvedValue({
      account_status: "PENDING",
    });

    await requireActiveAccount(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("should allow active accounts", async () => {
    mockPrisma.users.findUnique.mockResolvedValue({
      account_status: "ACTIVE",
    });

    await requireActiveAccount(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });
});
