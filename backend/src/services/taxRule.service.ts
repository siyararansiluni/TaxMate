
import { prisma } from "../config/database.js";

// Types
type CreateTaxRuleInput = {
  version_id: string;
  rule_name: string;
  rule_type: string;
  description?: string;
};

type UpdateTaxRuleInput = {
  rule_name?: string;
  rule_type?: string;
  description?: string;
};

type CreateTaxBracketInput = {
  rule_id: string;
  lower_limit: number;
  upper_limit?: number | null;
  tax_rate: number;
};

type UpdateTaxBracketInput = {
  lower_limit?: number;
  upper_limit?: number | null;
  tax_rate?: number;
};

// Helper: Ensure tax rule belongs to a DRAFT version
async function ensureDraftTaxRule(ruleId: string) {
  const rule = await prisma.tax_rules.findUnique({
    where: { rule_id: ruleId },
    include: {
      tax_rule_versions: true,
    },
  });

  if (!rule) {
    throw new Error("Tax rule not found");
  }

  if (rule.tax_rule_versions.status !== "DRAFT") {
    throw new Error("Only DRAFT tax rules can be modified");
  }

  return rule;
}

// Helper: Validate bracket limits and overlaps
async function validateBracket(
  ruleId: string,
  lowerLimit: number,
  upperLimit: number | null,
  excludeBracketId?: string
) {
  if (upperLimit !== null && upperLimit <= lowerLimit) {
    throw new Error("Upper limit must be greater than lower limit");
  }

  const existingBrackets = await prisma.tax_brackets.findMany({
    where: {
      rule_id: ruleId,
      ...(excludeBracketId
        ? { NOT: { bracket_id: excludeBracketId } }
        : {}),
    },
  });

  const overlaps = existingBrackets.some((bracket) => {
    const existingLower = Number(bracket.lower_limit);
    const existingUpper =
      bracket.upper_limit === null
        ? Infinity
        : Number(bracket.upper_limit);

    const newUpper = upperLimit === null ? Infinity : upperLimit;

    return lowerLimit < existingUpper && newUpper > existingLower;
  });

  if (overlaps) {
    throw new Error("Tax bracket overlaps with an existing bracket");
  }
}

// --------------------------------------------------
// TAX RULES
// --------------------------------------------------

// Retrieve all tax rules
export async function listTaxRules() {
  return prisma.tax_rules.findMany({
    include: {
      tax_rule_versions: {
        include: {
          tax_periods: true,
        },
      },
      tax_brackets: {
        orderBy: {
          lower_limit: "asc",
        },
      },
      tax_reliefs: true,
    },
    orderBy: {
      created_at: "desc",
    },
  });
}

// Retrieve tax rule by ID
export async function findTaxRuleById(ruleId: string) {
  return prisma.tax_rules.findUnique({
    where: {
      rule_id: ruleId,
    },
    include: {
      tax_rule_versions: {
        include: {
          tax_periods: true,
        },
      },
      tax_brackets: {
        orderBy: {
          lower_limit: "asc",
        },
      },
      tax_reliefs: true,
    },
  });
}

// Create tax rule
export async function createTaxRule(data: CreateTaxRuleInput) {
  const version = await prisma.tax_rule_versions.findUnique({
    where: {
      version_id: data.version_id,
    },
  });

  if (!version) {
    throw new Error("Tax rule version not found");
  }

  if (version.status !== "DRAFT") {
    throw new Error("Only DRAFT tax rules can be modified");
  }

  return prisma.tax_rules.create({
    data: {
      version_id: data.version_id,
      rule_name: data.rule_name,
      rule_type: data.rule_type,
      description: data.description,
    },
  });
}

// Update tax rule
export async function updateTaxRule(
  ruleId: string,
  data: UpdateTaxRuleInput
) {
  await ensureDraftTaxRule(ruleId);

  return prisma.tax_rules.update({
    where: {
      rule_id: ruleId,
    },
    data,
  });
}

// --------------------------------------------------
// TAX RULE VERSION
// --------------------------------------------------



type CreateTaxRuleVersionInput = {
  tax_period_id: string;
};

// Retrieve all tax rule versions
export async function listTaxRuleVersions() {
  return prisma.tax_rule_versions.findMany({
    include: {
      tax_periods: true,
      tax_rules: {
        include: {
          tax_brackets: {
            orderBy: {
              lower_limit: "asc",
            },
          },
          tax_reliefs: true,
        },
      },
    },
    orderBy: [
      {
        tax_period_id: "asc",
      },
      {
        version_number: "desc",
      },
    ],
  });
}

// Retrieve tax rule version by ID
export async function findTaxRuleVersionById(versionId: string) {
  return prisma.tax_rule_versions.findUnique({
    where: {
      version_id: versionId,
    },
    include: {
      tax_periods: true,
      tax_rules: {
        include: {
          tax_brackets: {
            orderBy: {
              lower_limit: "asc",
            },
          },
          tax_reliefs: true,
        },
      },
    },
  });
}

// Create a new DRAFT version
export async function createTaxRuleVersion(
  data: CreateTaxRuleVersionInput
) {
  return prisma.$transaction(async (tx) => {
    const period = await tx.tax_periods.findUnique({
      where: {
        tax_period_id: data.tax_period_id,
      },
    });

    if (!period) {
      throw new Error("Tax period not found");
    }

    const latestVersion = await tx.tax_rule_versions.findFirst({
      where: {
        tax_period_id: data.tax_period_id,
      },
      orderBy: {
        version_number: "desc",
      },
    });

    const nextVersionNumber =
      (latestVersion?.version_number ?? 0) + 1;

    return tx.tax_rule_versions.create({
      data: {
        tax_period_id: data.tax_period_id,
        version_number: nextVersionNumber,
        status: "DRAFT",
      },
      include: {
        tax_periods: true,
        tax_rules: true,
      },
    });
  });
}

// Publish a tax rule version
export async function activateTaxRuleVersion(versionId: string) {
  return prisma.$transaction(async (tx) => {
    const version = await tx.tax_rule_versions.findUnique({
      where: {
        version_id: versionId,
      },
      include: {
        tax_rules: {
          include: {
            tax_brackets: true,
          },
        },
      },
    });

    if (!version) {
      return null;
    }

    if (version.status !== "DRAFT") {
      throw new Error("Only DRAFT versions can be activated");
    }

    if (version.tax_rules.length === 0) {
      throw new Error("Cannot activate a version without tax rules");
    }

    const now = new Date();

    // Archive currently published version for this tax period
    await tx.tax_rule_versions.updateMany({
      where: {
        tax_period_id: version.tax_period_id,
        status: "PUBLISHED",
      },
      data: {
        status: "ARCHIVED",
        effective_to: now,
      },
    });

    // Publish selected version
    return tx.tax_rule_versions.update({
      where: {
        version_id: versionId,
      },
      data: {
        status: "PUBLISHED",
        effective_from: now,
        effective_to: null,
      },
      include: {
        tax_periods: true,
        tax_rules: {
          include: {
            tax_brackets: true,
            tax_reliefs: true,
          },
        },
      },
    });
  });
}

// --------------------------------------------------
// TAX BRACKETS
// --------------------------------------------------

// Retrieve all brackets for a tax rule
export async function listTaxBrackets(ruleId: string) {
  const rule = await prisma.tax_rules.findUnique({
    where: {
      rule_id: ruleId,
    },
  });

  if (!rule) {
    throw new Error("Tax rule not found");
  }

  return prisma.tax_brackets.findMany({
    where: {
      rule_id: ruleId,
    },
    orderBy: {
      lower_limit: "asc",
    },
  });
}

// Retrieve bracket by ID
export async function findTaxBracketById(bracketId: string) {
  return prisma.tax_brackets.findUnique({
    where: {
      bracket_id: bracketId,
    },
    include: {
      tax_rules: {
        include: {
          tax_rule_versions: true,
        },
      },
    },
  });
}

// Create bracket
export async function createTaxBracket(data: CreateTaxBracketInput) {
  await ensureDraftTaxRule(data.rule_id);

  const upperLimit = data.upper_limit ?? null;

  await validateBracket(
    data.rule_id,
    data.lower_limit,
    upperLimit
  );

  return prisma.tax_brackets.create({
    data: {
      rule_id: data.rule_id,
      lower_limit: data.lower_limit,
      upper_limit: upperLimit,
      tax_rate: data.tax_rate,
    },
  });
}

// Update bracket
export async function updateTaxBracket(
  bracketId: string,
  data: UpdateTaxBracketInput
) {
  const existingBracket = await prisma.tax_brackets.findUnique({
    where: {
      bracket_id: bracketId,
    },
  });

  if (!existingBracket) {
    throw new Error("Tax bracket not found");
  }

  await ensureDraftTaxRule(existingBracket.rule_id);

  const lowerLimit =
    data.lower_limit ?? Number(existingBracket.lower_limit);

  const upperLimit =
    data.upper_limit !== undefined
      ? data.upper_limit
      : existingBracket.upper_limit === null
        ? null
        : Number(existingBracket.upper_limit);

  await validateBracket(
    existingBracket.rule_id,
    lowerLimit,
    upperLimit,
    bracketId
  );

  return prisma.tax_brackets.update({
    where: {
      bracket_id: bracketId,
    },
    data: {
      ...(data.lower_limit !== undefined && {
        lower_limit: data.lower_limit,
      }),
      ...(data.upper_limit !== undefined && {
        upper_limit: data.upper_limit,
      }),
      ...(data.tax_rate !== undefined && {
        tax_rate: data.tax_rate,
      }),
    },
  });
}

// Delete bracket
export async function deleteTaxBracket(bracketId: string) {
  const bracket = await prisma.tax_brackets.findUnique({
    where: {
      bracket_id: bracketId,
    },
  });

  if (!bracket) {
    throw new Error("Tax bracket not found");
  }

  await ensureDraftTaxRule(bracket.rule_id);

  return prisma.tax_brackets.delete({
    where: {
      bracket_id: bracketId,
    },
  });
}
