
import "dotenv/config";
import { prisma } from "../lib/prisma";

const seedTaxRuleVersion = async () => {
  try {
    const taxPeriod = await prisma.tax_periods.findUnique({
      where: {
        period_name: "2025/2026",
      },
    });

    if (!taxPeriod) {
      throw new Error("Tax period not found!");
    }

    const version = await prisma.tax_rule_versions.upsert({
      where: {
        tax_period_id_version_number: {
          tax_period_id: taxPeriod.tax_period_id,
          version_number: 1,
        },
      },
      update: {},
      create: {
        tax_period_id: taxPeriod.tax_period_id,
        version_number: 1,
        status: "DRAFT",
        effective_from: new Date("2025-04-01T00:00:00.000Z"),
        effective_to: new Date("2026-03-31T00:00:00.000Z"),
      },
    });

    console.log("Tax rule version created or already exists!");
    console.log(version);
  } catch (error) {
    console.error("Error creating tax rule version:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

seedTaxRuleVersion();
