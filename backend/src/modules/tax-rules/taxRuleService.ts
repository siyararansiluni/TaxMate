
import { prisma } from "../../lib/prisma";

// Get all tax rules
export const getAllTaxRules = async () => {
  const taxRules = await prisma.tax_rules.findMany({
    include: {
      tax_brackets: true,
      tax_reliefs: true,
      tax_rule_versions: {
        include: {
          tax_periods: true,
        },
      },
    },
    orderBy: {
      created_at: "desc",
    },
  });

  return taxRules;
};

// Get a tax rule by ID
export const getTaxRuleById = async (ruleId: string) => {
  const taxRule = await prisma.tax_rules.findUnique({
    where: {
      rule_id: ruleId,
    },
    include: {
      tax_brackets: true,
      tax_reliefs: true,
      tax_rule_versions: {
        include: {
          tax_periods: true,
        },
      },
    },
  });

  return taxRule;
};

// Create a new tax rule
export const createTaxRule = async (data: {
  version_id: string;
  rule_name: string;
  rule_type: string;
  description?: string;
}) => {
  const newTaxRule = await prisma.tax_rules.create({
    data: {
      version_id: data.version_id,
      rule_name: data.rule_name,
      rule_type: data.rule_type,
      description: data.description,
    },
  });

  return newTaxRule;
};

// Update an existing tax rule
export const updateTaxRule = async (
  ruleId: string,
  data: {
    rule_name?: string;
    rule_type?: string;
    description?: string;
  }
) => {
  const updatedTaxRule = await prisma.tax_rules.update({
    where: {
      rule_id: ruleId,
    },
    data: {
      rule_name: data.rule_name,
      rule_type: data.rule_type,
      description: data.description,
    },
  });

  return updatedTaxRule;
};

 // Delete a tax rule safely
export const deleteTaxRule = async (ruleId: string) => {
  return await prisma.$transaction(async (tx) => {
    const taxRule = await tx.tax_rules.findUnique({
      where: {
        rule_id: ruleId,
      },
      include: {
        tax_rule_versions: {
          select: {
            status: true,
          },
        },
      },
    });

    if (!taxRule) {
      return { status: "NOT_FOUND" as const };
    }

    if (taxRule.tax_rule_versions.status !== "DRAFT") {
      return { status: "PROTECTED_VERSION" as const };
    }

    const existingCalculation =
      await tx.tax_calculation_details.findFirst({
        where: {
          rule_id: ruleId,
        },
        select: {
          detail_id: true,
        },
      });

    if (existingCalculation) {
      return { status: "IN_USE" as const };
    }

    await tx.tax_brackets.deleteMany({
      where: { rule_id: ruleId },
    });

    await tx.tax_reliefs.deleteMany({
      where: { rule_id: ruleId },
    });

    await tx.tax_rules.delete({
      where: { rule_id: ruleId },
    });

    return { status: "DELETED" as const };
  });
};
