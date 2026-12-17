
import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockPrisma, mockTx } = vi.hoisted(() => {
  const mockTx = {
    taxpayer_profiles: {
      findFirst: vi.fn(),
    },
    tax_periods: {
      findUnique: vi.fn(),
    },
    documents: {
      create: vi.fn(),
    },
    $queryRaw: vi.fn(),
  };

  return {
    mockTx,
    mockPrisma: {
      taxpayer_profiles: {
        findFirst: vi.fn(),
      },
      $transaction: vi.fn(),
    },
  };
});

vi.mock("../src/config/database.js", () => ({
  prisma: mockPrisma,
}));

import { uploadDocumentForUser } from "../src/services/document.service.js";

const validInput = {
  auth0UserId: "test-user",
  fileName: "test.pdf",
  fileType: "application/pdf",
  fileBuffer: Buffer.from("%PDF-1.7 test content"),
  category: "Income proof",
  taxPeriodId: "valid-tax-period-id",
};

describe("Document service upload validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockPrisma.$transaction.mockImplementation(
      async (callback: (tx: typeof mockTx) => Promise<unknown>) =>
        callback(mockTx)
    );
  });

  it("should reject unsupported file types", async () => {
    await expect(
      uploadDocumentForUser({
        ...validInput,
        fileType: "text/plain",
      })
    ).rejects.toThrow("Only PDF, JPG and PNG files are allowed");

    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  it("should reject invalid document categories", async () => {
    await expect(
      uploadDocumentForUser({
        ...validInput,
        category: "Invalid category",
      })
    ).rejects.toThrow("Invalid document category");

    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  it("should reject empty files", async () => {
    await expect(
      uploadDocumentForUser({
        ...validInput,
        fileBuffer: Buffer.alloc(0),
      })
    ).rejects.toThrow("File must be between 1 byte and 5 MB");

    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  it("should reject files larger than 5 MB", async () => {
    await expect(
      uploadDocumentForUser({
        ...validInput,
        fileBuffer: Buffer.alloc(5 * 1024 * 1024 + 1),
      })
    ).rejects.toThrow("File must be between 1 byte and 5 MB");

    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  it("should reject when taxpayer profile does not exist", async () => {
    mockTx.taxpayer_profiles.findFirst.mockResolvedValue(null);

    await expect(
      uploadDocumentForUser(validInput)
    ).rejects.toThrow("Taxpayer profile not found");

    expect(mockTx.$queryRaw).not.toHaveBeenCalled();
  });

  it("should reject an invalid tax period", async () => {
    mockTx.taxpayer_profiles.findFirst.mockResolvedValue({
      taxpayer_id: "test-taxpayer-id",
    });

    mockTx.tax_periods.findUnique.mockResolvedValue(null);

    await expect(
      uploadDocumentForUser(validInput)
    ).rejects.toThrow("Invalid tax period");

    expect(mockTx.$queryRaw).not.toHaveBeenCalled();
  });

  it("should reject when document metadata insert fails", async () => {
    mockTx.taxpayer_profiles.findFirst.mockResolvedValue({
      taxpayer_id: "test-taxpayer-id",
    });

    mockTx.tax_periods.findUnique.mockResolvedValue({
      tax_period_id: validInput.taxPeriodId,
    });

    mockTx.$queryRaw.mockResolvedValue([{ oid: 12345 }]);

    mockTx.documents.create.mockRejectedValue(
      new Error("Database insert failed")
    );

    await expect(
      uploadDocumentForUser(validInput)
    ).rejects.toThrow("Database insert failed");
  });
});
