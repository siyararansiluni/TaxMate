import { prisma } from "../config/database.js";

export async function getDocumentsForUser(auth0UserId: string) {
  const user = await prisma.users.findUnique({
    where: {
      auth0_user_id: auth0UserId,
    },
    select: {
      taxpayer_profiles: {
        select: {
          taxpayer_id: true,
        },
      },
    },
  });

  const taxpayerId = user?.taxpayer_profiles?.taxpayer_id;

  if (!taxpayerId) {
    throw new Error("Taxpayer profile not found");
  }

  return prisma.documents.findMany({
    where: {
      taxpayer_id: taxpayerId,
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
    },
  });
}