
import { prisma } from "../config/database.js";

async function getTaxpayerId(auth0UserId: string) {
  const user = await prisma.users.findUnique({
    where: { auth0_user_id: auth0UserId },
    select: {
      account_status: true,
      taxpayer_profiles: {
        select: {
          taxpayer_id: true,
        },
      },
    },
  });

  if (!user || user.account_status !== "ACTIVE") {
    throw new Error("User account not found or inactive");
  }

  if (!user.taxpayer_profiles) {
    throw new Error("Taxpayer profile not found");
  }

  return user.taxpayer_profiles.taxpayer_id;
}

// GET all income records belonging to the authenticated taxpayer
export async function getIncomeRecords(auth0UserId: string) {
  const taxpayerId = await getTaxpayerId(auth0UserId);

  return prisma.income_records.findMany({
    where: {
      taxpayer_id: taxpayerId,
    },
    include: {
      income_categories: {
        select: { category_name: true },
      },
      tax_periods: {
        select: { period_name: true },
      },
    },
    orderBy: {
      income_date: "desc",
    },
  });
}

// CREATE a new income record
export async function createIncomeRecord(
  auth0UserId: string,
  input: {
    category_id: string;
    tax_period_id: string;
    employment_id?: string | null;
    amount: number;
    income_date: string;
    description?: string | null;
  }
) {
  const taxpayerId = await getTaxpayerId(auth0UserId);

  const category = await prisma.income_categories.findUnique({
    where: { category_id: input.category_id },
  });

  if (!category || !category.is_active) {
    throw new Error("Invalid or inactive income category");
  }

  const taxPeriod = await prisma.tax_periods.findUnique({
    where: { tax_period_id: input.tax_period_id },
  });

  if (!taxPeriod) {
    throw new Error("Tax period not found");
  }

  if (input.employment_id) {
    const employment = await prisma.taxpayer_employments.findFirst({
      where: {
        employment_id: input.employment_id,
        taxpayer_id: taxpayerId,
        tax_period_id: input.tax_period_id,
      },
    });

    if (!employment) {
      throw new Error("Invalid employment record");
    }
  }

  return prisma.income_records.create({
    data: {
      taxpayer_id: taxpayerId,
      category_id: input.category_id,
      tax_period_id: input.tax_period_id,
      employment_id: input.employment_id ?? null,
      amount: input.amount,
      income_date: new Date(input.income_date),
      description: input.description ?? null,
    },
  });
}
