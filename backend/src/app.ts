
import express from "express";
import cors from "cors";
import multer from "multer";

import authRoutes from "./routes/auth.routes.js";

import adminRoutes from "./routes/admin.routes.js";
import taxRuleRoutes from "./routes/taxRule.routes.js";

import documentRoutes from "./routes/document.routes.js";
import taxPeriodRoutes from "./routes/taxPeriod.routes.js";

import advisorProfileRoutes from "./routes/advisor-profile.routes.js";

import advisorDirectoryRoutes from "./routes/advisor-directory.routes.js";

const app = express();

// Global middleware
const allowedOrigins = (
  process.env.CORS_ORIGINS ||
  "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
  })
);

app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);

app.use("/api/admin", adminRoutes);
app.use("/api/admin/tax-rules", taxRuleRoutes);

app.use("/api/documents", documentRoutes);
app.use("/api/tax-periods", taxPeriodRoutes);

app.use("/api/advisor/profile", advisorProfileRoutes);

app.use("/api/advisors", advisorDirectoryRoutes);

// Health check endpoint
app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "success",
    message: "TaxMate backend is running",
  });
});

// Global error handler
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Global error:", error);

  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      res.status(413).json({
        status: "error",
        message: "File size must not exceed 5 MB",
      });
      return;
    }

    res.status(400).json({
      status: "error",
      message: "Invalid file upload",
    });
    return;
  }

  if (
  error instanceof Error &&
  (
    error.message === "Only PDF, JPG and PNG files are allowed" ||
    error.message === "File content does not match the allowed file type"
  )
) {
  res.status(400).json({
    status: "error",
    message: error.message,
  });
  return;
}

  res.status(500).json({
    status: "error",
    message: "Internal server error",
  });
});

export default app;
