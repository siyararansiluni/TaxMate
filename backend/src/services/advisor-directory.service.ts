import { prisma } from "../config/database.js";

const publicAdvisorSelect = {
  advisor_id: true,
  full_name: true,
  qualifications: true,
  experience_years: true,
  specialization: true,
  location: true,
  about: true,
  services: true,
  profile_picture_url: true,
  phone: true,
  users: {
    select: { email: true },
  },
} as const;

const activeAdvisorFilter = {
  users: {
    is: {
      account_status: "ACTIVE",
      user_roles: {
        some: {
          roles: {
            is: { role_name: "ADVISOR" },
          },
        },
      },
    },
  },
} as const;

export async function listDirectoryAdvisors() {
  return prisma.advisor_profiles.findMany({
    where: {
      ...activeAdvisorFilter,
      full_name: { not: null },
    },
    select: publicAdvisorSelect,
    orderBy: { full_name: "asc" },
  });
}

export async function findDirectoryAdvisor(advisorId: string) {
  return prisma.advisor_profiles.findFirst({
    where: {
      advisor_id: advisorId,
      ...activeAdvisorFilter,
      full_name: { not: null },
    },
    select: publicAdvisorSelect,
  });
}