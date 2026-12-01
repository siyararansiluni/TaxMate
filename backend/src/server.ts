
import "dotenv/config";
import express from "express";
import { prisma } from "./lib/prisma";
import taxRuleRoutes from "./modules/tax-rules/taxRuleRoutes";

const app = express();
const PORT = 5001;

app.use(express.json());

// Admin Tax Rules Routes
app.use("/api/admin/tax-rules", taxRuleRoutes);

// Welcome route
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to TaxMate Backend API!",
    status: "Server is running successfully",
  });
});

// Database connection test
app.get("/db-test", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      message: "Neon database connected successfully!",
      status: "Connected",
    });
  } catch (error) {
    console.error("Database connection error:", error);

    res.status(500).json({
      message: "Database connection failed",
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(
    `TaxMate server running on http://localhost:${PORT}`
  );
});
