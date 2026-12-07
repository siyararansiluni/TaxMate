import express from "express";
import cors from "cors";

import authRoutes from "./routes/auth.routes.js";

import adminRoutes from "./routes/admin.routes.js";

import documentRoutes from "./routes/document.routes.js";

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



app.use("/api/auth", authRoutes);
// Health check endpoint
app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "success",
    message: "TaxMate backend is running",
  });
});

app.use("/api/admin", adminRoutes);
app.use("/api/documents", documentRoutes);

export default app;