
import "dotenv/config";
import { prisma } from "../lib/prisma";

const seedTaxBrackets = async () => {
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

    const brackets = [
      { lower_limit: "0", upper_limit: "1000000", tax_rate: "0.0600" },
      { lower_limit: "1000000", upper_limit: "1500000", tax_rate: "0.1800" },
      { lower_limit: "1500000", upper_limit: "2000000", tax_rate: "0.2400" },
      { lower_limit: "2000000", upper_limit: "2500000", tax_rate: "0.3000" },
      { lower_limit: "2500000", upper_limit: null, tax_rate: "0.3600" },
    ];

    await prisma.$transaction(
      brackets.map((bracket) =>
        prisma.tax_brackets.upsert({
          where: {
            rule_id_lower_limit: {
              rule_id: rule.rule_id,
              lower_limit: bracket.lower_limit,
            },
          },
          update: {
            upper_limit: bracket.upper_limit,
            tax_rate: bracket.tax_rate,
          },
          create: {
            rule_id: rule.rule_id,
            lower_limit: bracket.lower_limit,
            upper_limit: bracket.upper_limit,
            tax_rate: bracket.tax_rate,
          },
        })
      )
    );

    console.log("Tax brackets created successfully!");

    const savedBrackets = await prisma.tax_brackets.findMany({
      where: { rule_id: rule.rule_id },
      orderBy: { lower_limit: "asc" },
    });

    console.log(savedBrackets);
  } catch (error) {
    console.error("Error creating tax brackets:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

seedTaxBrackets();
