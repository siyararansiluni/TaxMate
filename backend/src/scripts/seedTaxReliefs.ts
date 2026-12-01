
import "dotenv/config";
import { prisma } from "../lib/prisma";

const seedTaxReliefs = async () => {
  try {
    const rule = await prisma.tax_rules.findFirst({
      where: {
        rule_name: "Personal Income Tax",
        rule_type: "BRACKET",
      },
      orderBy: {
        created_at: "desc",
      },
    });

    if (!rule) {
      throw new Error("Personal Income Tax Rule not found!");
    }

    const existingRelief = await prisma.tax_reliefs.findFirst({
      where: {
        rule_id: rule.rule_id,
        relief_name: "Personal Relief",
      },
    });

    const relief = existingRelief
      ? await prisma.tax_reliefs.update({
          where: {
            relief_id: existingRelief.relief_id,
          },
          data: {
            amount: "1800000",
            conditions: {
              assessment_year: "2025/2026",
              currency: "LKR",
            },
          },
        })
      : await prisma.tax_reliefs.create({
          data: {
            rule_id: rule.rule_id,
            relief_name: "Personal Relief",
            amount: "1800000",
            conditions: {
              assessment_year: "2025/2026",
              currency: "LKR",
            },
          },
        });

    console.log("Personal Relief saved successfully!");
    console.log(relief);
  } catch (error) {
    console.error("Error creating tax relief:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};
seedTaxReliefs();
