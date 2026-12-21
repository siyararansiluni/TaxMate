import { prisma } from "../config/database.js";

import {
  deleteAuth0User,
  setAuth0UserBlocked,
} from "./auth0.service.js";

const adminUserSelect = {
  user_id: true,
  email: true,
  account_status: true,
  created_at: true,
  user_roles: {
    select: {
      roles: {
        select: {
          role_name: true,
        },
      },
    },
  },
  taxpayer_profiles: {
    select: {
      full_name: true,
    },
  },
  advisor_profiles: {
    select: {
      qualifications: true,
      experience_years: true,
      specialization: true,
      phone: true,
    },
  },
} as const;

export async function listAdminUsers() {
  return prisma.users.findMany({
    where: { account_status: { not: "DELETED" } },
    select: adminUserSelect,
    orderBy: { created_at: "desc" },
  });
}

export async function findAdminUserById(userId: string) {
  return prisma.users.findUnique({
    where: { user_id: userId },
    select: adminUserSelect,
  });
}

export async function getAdminDashboardStats() {
  const notDeleted = {
    account_status: { not: "DELETED" },
  };

  const [totalUsers, taxpayers, advisors, admins, pendingAdvisorApprovals] =
    await Promise.all([
      prisma.users.count({
        where: notDeleted,
      }),
      prisma.user_roles.count({
        where: {
          users: { is: notDeleted },
          roles: { is: { role_name: "TAXPAYER" } },
        },
      }),
      prisma.user_roles.count({
        where: {
          users: { is: notDeleted },
          roles: { is: { role_name: "ADVISOR" } },
        },
      }),
      prisma.user_roles.count({
        where: {
          users: { is: notDeleted },
          roles: { is: { role_name: "ADMIN" } },
        },
      }),
      prisma.advisor_applications.count({
        where: { status: "PENDING" },
      }),
    ]);

  return { totalUsers, taxpayers, advisors, admins, pendingAdvisorApprovals };
}

export async function setAdminUserStatus(
  userId: string,
  accountStatus: "ACTIVE" | "DEACTIVATED"
) {
  const user = await prisma.users.findUnique({
    where: { user_id: userId },
    select: {
      auth0_user_id: true,
      account_status: true,
      user_roles: {
        select: {
          roles: {
            select: { role_name: true },
          },
        },
      },
    },
  });

  if (!user || user.account_status === "DELETED") {
    throw new Error("USER_NOT_FOUND");
  }

  if (user.user_roles.some(({ roles }) => roles.role_name === "ADMIN")) {
    throw new Error("ADMIN_USER_ACTION_NOT_ALLOWED");
  }

  if (accountStatus === "DEACTIVATED") {
    // Update locally first so existing tokens are rejected if Auth0 fails.
    const updatedUser = await prisma.users.update({
      where: { user_id: userId },
      data: {
        account_status: "DEACTIVATED",
        updated_at: new Date(),
      },
    });

    await setAuth0UserBlocked(user.auth0_user_id, true);
    return updatedUser;
  }

  // Unblock Auth0 before allowing the local account to become active.
  await setAuth0UserBlocked(user.auth0_user_id, false);

  return prisma.users.update({
    where: { user_id: userId },
    data: {
      account_status: "ACTIVE",
      updated_at: new Date(),
    },
  });
}

export async function deleteAdminUserById(userId: string) {
  const user = await prisma.users.findUnique({
    where: { user_id: userId },
    select: {
      auth0_user_id: true,
      account_status: true,
      user_roles: {
        select: {
          roles: {
            select: { role_name: true },
          },
        },
      },
    },
  });

  if (!user) {
    throw new Error("USER_NOT_FOUND");
  }

  if (user.user_roles.some(({ roles }) => roles.role_name === "ADMIN")) {
    throw new Error("ADMIN_USER_ACTION_NOT_ALLOWED");
  }

  if (user.account_status !== "DELETED") {
    // Keep local access disabled if Auth0 deletion fails.
    await prisma.users.update({
      where: { user_id: userId },
      data: {
        account_status: "DEACTIVATED",
        updated_at: new Date(),
      },
    });

    // Auth0 404 is treated as already deleted, making retries safe.
    await deleteAuth0User(user.auth0_user_id);
  }

  // Database foreign-key cascades remove this user's dependent rows.
  await prisma.users.delete({
    where: { user_id: userId },
  });
}
export async function listPendingAdvisorApplications() {
  return prisma.advisor_applications.findMany({
    where: { status: "PENDING" },
    select: {
      application_id: true,
      created_at: true,
      advisor_profiles: {
        select: {
          full_name: true,
          qualifications: true,
          experience_years: true,
          specialization: true,
          registration_number: true,
          users: { select: { email: true } },
        },
      },
    },
    orderBy: { created_at: "asc" },
  });
}