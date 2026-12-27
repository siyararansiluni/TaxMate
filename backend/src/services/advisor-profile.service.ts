import { prisma } from "../config/database.js";
import type { AdvisorProfileUpdate } from "../validators/advisor-profile.validator.js";

export async function getAdvisorProfile(auth0UserId: string) {
  const profile = await prisma.advisor_profiles.findFirst({
    where: {
      users: { auth0_user_id: auth0UserId },
    },
    select: {
      full_name: true,
      phone: true,
      nic: true,
      registration_number: true,
      qualifications: true,
      experience_years: true,
      location: true,
      about: true,
      services: true,
      profile_picture_url: true,
      users: {
        select: { email: true },
      },
    },
  });

  if (!profile) {
    throw new Error("Advisor profile not found");
  }

  return {
    full_name: profile.full_name,
    email: profile.users.email,
    phone: profile.phone,
    nic: profile.nic,
    registration_number: profile.registration_number,
    qualifications: profile.qualifications,
    experience_years: profile.experience_years,
    location: profile.location,
    about: profile.about,
    services: profile.services,
    profile_picture_url: profile.profile_picture_url,
  };
}

export async function updateAdvisorProfile(
  auth0UserId: string,
  data: AdvisorProfileUpdate
) {
  const profile = await prisma.advisor_profiles.findFirst({
    where: {
      users: { auth0_user_id: auth0UserId },
    },
    select: { advisor_id: true },
  });

  if (!profile) {
    throw new Error("Advisor profile not found");
  }

  return prisma.advisor_profiles.update({
    where: { advisor_id: profile.advisor_id },
    data,
    select: {
      full_name: true,
      phone: true,
      nic: true,
      qualifications: true,
      experience_years: true,
      location: true,
      about: true,
      services: true,
      profile_picture_url: true,
    },
  });
}