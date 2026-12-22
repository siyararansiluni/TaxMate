import express from "express";
import cors from "cors";

import authRoutes from "./routes/auth.routes.js";

import adminRoutes from "./routes/admin.routes.js";
import taxRuleRoutes from "./routes/taxRule.routes.js";

import documentRoutes from "./routes/document.routes.js";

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

app.use("/api/advisor/profile", advisorProfileRoutes);

app.use("/api/advisors", advisorDirectoryRoutes);

// Health check endpoint
app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "success",
    message: "TaxMate backend is running",
  });
});

export default app;