import { createHash, randomBytes } from "node:crypto";

import { prisma } from "../config/database.js";

import {
  createAuth0User,
  deleteAuth0User,
  isAuth0EmailVerified,
  loginWithAuth0,
  sendVerificationEmail,
  updateAuth0Password,
} from "./auth0.service.js";

import { sendPasswordResetEmail } from "./mailer.service.js";

import type {
  LoginInput,
  RegisterAdvisorInput,
  RegisterInput,
} from "../validators/auth.validator.js";

import { createRemoteJWKSet, jwtVerify } from "jose";

const auth0Domain = process.env.AUTH0_DOMAIN;
const auth0Audience = process.env.AUTH0_AUDIENCE;

if (!auth0Domain || !auth0Audience) {
  throw new Error("Auth0 JWT verification environment variables are missing");
}

const JWKS = createRemoteJWKSet(
  new URL(`https://${auth0Domain}/.well-known/jwks.json`)
);

async function withAuth0Cleanup<T>(
  auth0UserId: string,
  operation: () => Promise<T>
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    try {
      await deleteAuth0User(auth0UserId);
    } catch (cleanupError) {
      console.error("Failed to clean up Auth0 user:", cleanupError);
    }

    throw error;
  }
}

async function trySendVerificationEmail(userId: string): Promise<boolean> {
  try {
    await sendVerificationEmail(userId);
    return true;
  } catch (error) {
    console.error("Failed to send verification email:", error);
    return false;
  }
}

function hashResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function requestPasswordReset(email: string): Promise<void> {
  const user = await prisma.users.findFirst({
    where: {
      email: {
        equals: email.trim(),
        mode: "insensitive",
      },
      account_status: "ACTIVE",
    },
    select: {
      user_id: true,
      email: true,
    },
  });

  // Keep the response generic so callers cannot discover registered emails.
  if (!user) return;

  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashResetToken(token);

  await prisma.password_reset_tokens.deleteMany({
    where: { user_id: user.user_id },
  });

  const resetToken = await prisma.password_reset_tokens.create({
    data: {
      user_id: user.user_id,
      token_hash: tokenHash,
      expires_at: new Date(Date.now() + 15 * 60 * 1000),
    },
  });

  try {
    await sendPasswordResetEmail(user.email, token);
  } catch (error) {
    await prisma.password_reset_tokens.delete({
      where: { token_id: resetToken.token_id },
    });

    console.error("Password reset email delivery failed:", error);
  }
}

export async function completePasswordReset(
  token: string,
  password: string
): Promise<void> {
  const now = new Date();
  const tokenHash = hashResetToken(token);

  const resetToken = await prisma.password_reset_tokens.findUnique({
    where: { token_hash: tokenHash },
    include: {
      users: {
        select: { auth0_user_id: true },
      },
    },
  });

  if (
    !resetToken ||
    resetToken.used_at !== null ||
    resetToken.expires_at <= now
  ) {
    throw new Error("INVALID_PASSWORD_RESET_TOKEN");
  }

  // Claim the token atomically so concurrent requests cannot both use it.
  const claimed = await prisma.password_reset_tokens.updateMany({
    where: {
      token_id: resetToken.token_id,
      used_at: null,
      expires_at: { gt: now },
    },
    data: { used_at: now },
  });

  if (claimed.count !== 1) {
    throw new Error("INVALID_PASSWORD_RESET_TOKEN");
  }

  try {
    await updateAuth0Password(
      resetToken.users.auth0_user_id,
      password
    );
  } catch (error) {
    // Permit a retry if Auth0 rejected or could not process the update.
    await prisma.password_reset_tokens.updateMany({
      where: { token_id: resetToken.token_id },
      data: { used_at: null },
    });

    throw error;
  }
}

export async function registerTaxpayer(input: RegisterInput) {
  const existingUser = await prisma.users.findFirst({
    where: {
      email: {
        equals: input.email,
        mode: "insensitive",
      },
    },
  });

  if (existingUser) {
    throw new Error("An account with this email already exists");
  }

  const existingProfile = await prisma.taxpayer_profiles.findFirst({
    where: { nic: input.nic },
  });

  if (existingProfile) {
    throw new Error("An account with this NIC already exists");
  }

  const taxpayerRole = await prisma.roles.findUnique({
    where: { role_name: "TAXPAYER" },
  });

  if (!taxpayerRole) {
    throw new Error("TAXPAYER role not found in database");
  }

  const auth0UserId = await createAuth0User({
    email: input.email,
    password: input.password,
    full_name: input.full_name,
  });

  const result = await withAuth0Cleanup(auth0UserId, () =>
    prisma.$transaction(async (tx) => {
      const user = await tx.users.create({
        data: {
          auth0_user_id: auth0UserId,
          email: input.email,
          account_status: "PENDING_VERIFICATION",
        },
      });

      await tx.user_roles.create({
        data: {
          user_id: user.user_id,
          role_id: taxpayerRole.role_id,
        },
      });

      const profile = await tx.taxpayer_profiles.create({
        data: {
          user_id: user.user_id,
          full_name: input.full_name,
          nic: input.nic,
        },
      });

      return {
        user_id: user.user_id,
        email: user.email,
        full_name: profile.full_name,
        role: "TAXPAYER",
      };
    })
  );

  const verificationEmailSent = await trySendVerificationEmail(auth0UserId);

  return { ...result, verificationEmailSent };
}

export async function registerAdvisor(input: RegisterAdvisorInput) {
  const existingUser = await prisma.users.findFirst({
    where: {
      email: {
        equals: input.email,
        mode: "insensitive",
      },
    },
  });

  if (existingUser) {
    throw new Error("An account with this email already exists");
  }

  const existingNic = await prisma.advisor_profiles.findFirst({
    where: { nic: input.nic },
  });

  if (existingNic) {
    throw new Error("An advisor with this NIC already exists");
  }

  const existingRegistrationNumber = await prisma.advisor_profiles.findFirst({
    where: { registration_number: input.registration_number },
  });

  if (existingRegistrationNumber) {
    throw new Error(
      "An advisor with this registration number already exists"
    );
  }

  const advisorRole = await prisma.roles.findUnique({
    where: { role_name: "ADVISOR" },
  });

  if (!advisorRole) {
    throw new Error("ADVISOR role not found in database");
  }

  const auth0UserId = await createAuth0User({
    email: input.email,
    password: input.password,
    full_name: input.full_name,
  });

  const experienceYears: Record<string, number> = {
    "Less than 1 year": 0,
    "1–3 years": 2,
    "3–5 years": 4,
    "5–10 years": 7,
    "10+ years": 10,
  };

  const result = await withAuth0Cleanup(auth0UserId, () =>
    prisma.$transaction(async (tx) => {
      const user = await tx.users.create({
        data: {
          auth0_user_id: auth0UserId,
          email: input.email,
          account_status: "PENDING_VERIFICATION",
        },
      });

      await tx.user_roles.create({
        data: {
          user_id: user.user_id,
          role_id: advisorRole.role_id,
        },
      });

      const profile = await tx.advisor_profiles.create({
        data: {
          user_id: user.user_id,
          full_name: input.full_name,
          phone: input.phone,
          nic: input.nic,
          registration_number: input.registration_number,
          qualifications: input.qualification,
          experience_years: experienceYears[input.experience] ?? null,
          specialization: input.qualification,
        },
      });

      return {
        user_id: user.user_id,
        email: user.email,
        full_name: input.full_name,
        role: "ADVISOR",
        advisor_profile: profile,
      };
    })
  );

  const verificationEmailSent = await trySendVerificationEmail(auth0UserId);

  return { ...result, verificationEmailSent };
}

export async function resendVerificationForEmail(
  email: string
): Promise<void> {
  const user = await prisma.users.findFirst({
    where: {
      email: { equals: email, mode: "insensitive" },
      account_status: "PENDING_VERIFICATION",
    },
    select: { auth0_user_id: true },
  });

  if (!user) return;

  if (await isAuth0EmailVerified(user.auth0_user_id)) return;

  await sendVerificationEmail(user.auth0_user_id);
}

export async function getAuthenticatedUser(auth0UserId: string) {
  const user = await prisma.users.findUnique({
    where: { auth0_user_id: auth0UserId },
    select: {
      user_id: true,
      email: true,
      account_status: true,
      user_roles: {
        select: {
          roles: {
            select: { role_name: true },
          },
        },
      },
      taxpayer_profiles: {
        select: { full_name: true },
      },
      advisor_profiles: {
        select: {
          full_name: true,
          qualifications: true,
          experience_years: true,
        },
      },
    },
  });

  if (!user) {
    throw new Error("User account not found");
  }

  if (user.account_status !== "ACTIVE") {
    throw new Error("Your account is not active");
  }

  return {
    user_id: user.user_id,
    email: user.email,
    roles: user.user_roles.map((userRole) => userRole.roles.role_name),
    taxpayer_profile: user.taxpayer_profiles,
    advisor_profile: user.advisor_profiles,
  };
}

export async function loginUser(input: LoginInput) {
  const auth0Response = await loginWithAuth0({
    email: input.email,
    password: input.password,
  });

  const { payload } = await jwtVerify(auth0Response.access_token, JWKS, {
    issuer: `https://${auth0Domain}/`,
    audience: auth0Audience,
  });

  const auth0UserId = payload.sub;

  if (!auth0UserId) {
    throw new Error("Auth0 token does not contain a user ID");
  }

  if (!(await isAuth0EmailVerified(auth0UserId))) {
    throw new Error("EMAIL_NOT_VERIFIED");
  }

  const localUser = await prisma.users.findUnique({
    where: { auth0_user_id: auth0UserId },
    select: { account_status: true },
  });

  if (!localUser) {
    throw new Error("User account not found");
  }

  if (localUser.account_status === "PENDING_VERIFICATION") {
    await prisma.users.updateMany({
      where: {
        auth0_user_id: auth0UserId,
        account_status: "PENDING_VERIFICATION",
      },
      data: { account_status: "ACTIVE" },
    });
  }

  const user = await getAuthenticatedUser(auth0UserId);

  return {
    access_token: auth0Response.access_token,
    token_type: auth0Response.token_type,
    expires_in: auth0Response.expires_in,
    user,
  };
}