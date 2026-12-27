
import { prisma } from "../config/database.js";

export async function getActiveTaxPeriods() {
  return prisma.tax_periods.findMany({
    where: {
      status: "ACTIVE",
    },
    select: {
      tax_period_id: true,
      period_name: true,
      start_date: true,
      end_date: true,
    },
    orderBy: {
      start_date: "desc",
    },
  });
}

export async function getAllTaxPeriods() {
  return prisma.tax_periods.findMany({
    select: {
      tax_period_id: true,
      period_name: true,
      start_date: true,
      end_date: true,
    },
    orderBy: {
      start_date: "desc",
    },
  });
}
