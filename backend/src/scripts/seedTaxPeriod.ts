
import "dotenv/config";
import { prisma } from "../lib/prisma";

const seedTaxPeriod = async () => {
  try {
    const taxPeriod = await prisma.tax_periods.upsert({
      where: {
        period_name: "2025/2026",
      },
      update: {},
      create: {
        period_name: "2025/2026",
        start_date: new Date("2025-04-01T00:00:00.000Z"),
        end_date: new Date("2026-03-31T00:00:00.000Z"),
        status: "ACTIVE",
      },
    });

    console.log("Tax period created or already exists!");
    console.log(taxPeriod);
  } catch (error) {
    console.error("Error creating tax period:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

seedTaxPeriod();
