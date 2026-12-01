
import "dotenv/config";
import { prisma } from "../lib/prisma";

const seedPersonalIncomeTaxRule = async () => {
  try {
    const version = await prisma.tax_rule_versions.findUnique({
      where: {
        tax_period_id_version_number: {
          tax_period_id: "aeeaeefd-4e6a-44b1-8662-c3916efbf17c",
          version_number: 1,
        },
      },
    });

    if (!version) {
      throw new Error("Tax rule version not found!");
    }

    const existingRule = await prisma.tax_rules.findFirst({
      where: {
        version_id: version.version_id,
        rule_name: "Personal Income Tax",
      },
    });

    const rule = existingRule ?? await prisma.tax_rules.create({
      data: {
        version_id: version.version_id,
        rule_name: "Personal Income Tax",
       rule_type: "BRACKET",
        description: "Personal income tax rules for assessment year 2025/2026",
        configuration: {},
      },
    });

    console.log("Personal Income Tax Rule created or already exists!");
    console.log(rule);
  } catch (error) {
    console.error("Error creating tax rule:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

seedPersonalIncomeTaxRule();
