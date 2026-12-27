
import { describe, it, expect, vi } from "vitest";
import express from "express";
import request from "supertest";
import type { Request, Response, NextFunction } from "express";

import {
  documentUpload,
  validateDocumentContent,
} from "../src/middleware/document-upload.js";

describe("Document upload validation", () => {
  it("should reject an empty file", () => {
    const req = {
      file: {
        mimetype: "application/pdf",
        buffer: Buffer.alloc(0),
      },
    } as unknown as Request;

    const next = vi.fn() as unknown as NextFunction;

    validateDocumentContent(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });

  it("should reject PDF with invalid content", () => {
    const req = {
      file: {
        mimetype: "application/pdf",
        buffer: Buffer.from("This is not a PDF"),
      },
    } as unknown as Request;

    const next = vi.fn() as unknown as NextFunction;

    validateDocumentContent(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });

  it("should accept a valid PDF file signature", () => {
    const req = {
      file: {
        mimetype: "application/pdf",
        buffer: Buffer.from("%PDF-1.7 test content"),
      },
    } as unknown as Request;

    const next = vi.fn() as unknown as NextFunction;

    validateDocumentContent(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith();
  });

  it("should reject PNG with invalid content", () => {
    const req = {
      file: {
        mimetype: "image/png",
        buffer: Buffer.from("invalid image"),
      },
    } as unknown as Request;

    const next = vi.fn() as unknown as NextFunction;

    validateDocumentContent(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });

  it("should reject JPEG with invalid content", () => {
    const req = {
      file: {
        mimetype: "image/jpeg",
        buffer: Buffer.from("invalid image"),
      },
    } as unknown as Request;

    const next = vi.fn() as unknown as NextFunction;

    validateDocumentContent(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });

  it("should allow requests without a file to continue", () => {
    const req = {} as Request;
    const next = vi.fn() as unknown as NextFunction;

    validateDocumentContent(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith();
  });

  it("should reject unsupported MIME types through real Multer middleware", async () => {
    const app = express();

    app.post(
      "/upload",
      documentUpload.single("file"),
      (_req, res) => {
        res.status(200).json({ message: "Uploaded" });
      }
    );

    app.use(
      (err: Error, _req: Request, res: Response, _next: NextFunction) => {
        res.status(400).json({ message: err.message });
      }
    );

    const response = await request(app)
      .post("/upload")
      .attach("file", Buffer.from("test content"), {
        filename: "test.txt",
        contentType: "text/plain",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "Only PDF, JPG and PNG files are allowed"
    );
  });

  it("should reject files larger than 5 MB through real Multer middleware", async () => {
    const app = express();

    app.post(
      "/upload",
      documentUpload.single("file"),
      (_req, res) => {
        res.status(200).json({ message: "Uploaded" });
      }
    );

    app.use(
      (err: Error, _req: Request, res: Response, _next: NextFunction) => {
        res.status(400).json({ message: err.message });
      }
    );

    const oversizedBuffer = Buffer.alloc(5 * 1024 * 1024 + 1);

    const response = await request(app)
      .post("/upload")
      .attach("file", oversizedBuffer, {
        filename: "large.pdf",
        contentType: "application/pdf",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("File too large");
  });
});
