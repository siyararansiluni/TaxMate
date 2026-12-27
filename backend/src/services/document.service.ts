
import { prisma } from "../config/database.js";

type DocumentFilters = {
  taxYear?: string;
  category?: string;
  search?: string;
};

type UploadDocumentInput = {
  auth0UserId: string;
  fileName: string;
  fileType: string;
  fileBuffer: Buffer;
  category: string;
  taxPeriodId?: string;
};

const ALLOWED_CATEGORIES = [
  "Income proof",
  "Deduction proof",
  "Financial record",
  "Identity document",
  "Other",
];

const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
];

const MAX_FILE_SIZE = 5 * 1024 * 1024;

// Get documents belonging to the logged-in taxpayer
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

  return prisma.documents.findMany({
    where: {
      taxpayer_id: taxpayer.taxpayer_id,

      ...(category
        ? { document_category: category }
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
}

// Upload a document and store its actual file content
// in PostgreSQL Large Object storage
export async function uploadDocumentForUser(
  input: UploadDocumentInput
) {
  const {
    auth0UserId,
    fileName,
    fileType,
    fileBuffer,
    category,
    taxPeriodId,
  } = input;

  // Validate file type
  if (!ALLOWED_FILE_TYPES.includes(fileType)) {
    throw new Error("Only PDF, JPG and PNG files are allowed");
  }

  // Validate document category
  if (!ALLOWED_CATEGORIES.includes(category)) {
    throw new Error("Invalid document category");
  }

  // Validate file size
  if (fileBuffer.length === 0 || fileBuffer.length > MAX_FILE_SIZE) {
    throw new Error("File must be between 1 byte and 5 MB");
  }

  return prisma.$transaction(
    async (tx) => {
      // Find the logged-in taxpayer
      const taxpayer = await tx.taxpayer_profiles.findFirst({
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

      // Validate tax period
      if (taxPeriodId) {
        const taxPeriod = await tx.tax_periods.findUnique({
          where: {
            tax_period_id: taxPeriodId,
          },
          select: {
            tax_period_id: true,
          },
        });

        if (!taxPeriod) {
          throw new Error("Invalid tax period");
        }
      }


      const result = await tx.$queryRaw<Array<{ oid: number }>>`
        SELECT lo_from_bytea(0, ${fileBuffer}::bytea)::int AS oid
      `;

      const oid = result[0]?.oid;

      if (!oid) {
        throw new Error("Failed to store file");
      }

      const document = await tx.documents.create({
        data: {
          taxpayer_id: taxpayer.taxpayer_id,
          file_name: fileName,
          storage_key: `large-object:${oid}`,
          large_object_oid: oid,
          file_type: fileType,
          file_size: BigInt(fileBuffer.length),
          document_category: category,
          tax_period_id: taxPeriodId ?? null,
        },

        select: {
          document_id: true,
          file_name: true,
          file_type: true,
          file_size: true,
          uploaded_at: true,
          document_category: true,
          tax_period_id: true,
          large_object_oid: true,
        },
      });

      return {
        ...document,
        file_size: document.file_size.toString(),
      };
    },
    {
      maxWait: 10000,
      timeout: 30000,
    }
  );
}
