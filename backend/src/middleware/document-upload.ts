
import multer from "multer";
import type { Request, Response, NextFunction } from "express";

const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
];

const MAX_FILE_SIZE = 5 * 1024 * 1024;

type UploadedRequest = Request & {
  file?: {
    mimetype: string;
    buffer: Buffer;
  };
};

const storage = multer.memoryStorage();

export const documentUpload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_FILE_TYPES.includes(file.mimetype)) {
      callback(
        new Error("Only PDF, JPG and PNG files are allowed")
      );
      return;
    }

    callback(null, true);
  },
});

export function validateDocumentContent(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const uploadedFile = (req as UploadedRequest).file;

  if (!uploadedFile) {
    next();
    return;
  }

  const buffer = uploadedFile.buffer;

  const isPdf =
    uploadedFile.mimetype === "application/pdf" &&
    buffer.subarray(0, 5).toString() === "%PDF-";

  const isJpeg =
    uploadedFile.mimetype === "image/jpeg" &&
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  const isPng =
    uploadedFile.mimetype === "image/png" &&
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([
        0x89, 0x50, 0x4e, 0x47,
        0x0d, 0x0a, 0x1a, 0x0a,
      ])
    );

  if (!isPdf && !isJpeg && !isPng) {
    next(
      new Error("File content does not match the allowed file type")
    );
    return;
  }

  next();
}
