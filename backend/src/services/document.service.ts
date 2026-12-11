
import { prisma } from "../config/database.js";

type DocumentFilters = {
  taxYear?: string;
  category?: string;
  search?: string;
};

export async function getDocumentsForUser(
  auth0UserId: string,
  filters: DocumentFilters = {}
) {
  const taxpayer = await prisma.taxpayer_profiles.findFirst({
    where: {
      users: {
        auth0_user_id: auth0UserId,
      },
    },
    select: {
      taxpayer_id: true,
    },
  });

  if (!taxpayer) {
    throw new Error("Taxpayer profile not found");
  }

  const taxYear = filters.taxYear?.trim();
  const category = filters.category?.trim();
  const search = filters.search?.trim();

  const documents = await prisma.documents.findMany({
    where: {
      taxpayer_id: taxpayer.taxpayer_id,

      ...(category
        ? {
            document_category: category,
          }
        : {}),

      ...(taxYear
        ? {
            tax_periods: {
              is: {
                period_name: taxYear,
              },
            },
          }
        : {}),

      ...(search
        ? {
            file_name: {
              contains: search,
              mode: "insensitive",
            },
          }
        : {}),
    },

    orderBy: {
      uploaded_at: "desc",
    },

    select: {
      document_id: true,
      file_name: true,
      file_type: true,
      file_size: true,
      uploaded_at: true,
      document_category: true,
      tax_period_id: true,
      tax_periods: {
        select: {
          period_name: true,
        },
      },
    },
  });

  return documents;
}
