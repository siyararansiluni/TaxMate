import { getAccessToken } from "../auth/session";

export interface Advisor {
  id: string;
  initials: string;
  name: string;
  title: string;
  specialization: string | null;
  years: number | null;
  location: string | null;
  about: string | null;
  phone: string | null;
  email: string;
  services: string[];
  profilePictureUrl: string | null;
}

interface ApiAdvisor {
  advisor_id: string;
  full_name: string | null;
  qualifications: string | null;
  experience_years: number | null;
  specialization: string | null;
  location: string | null;
  about: string | null;
  services: string[];
  profile_picture_url: string | null;
  phone: string | null;
  users: { email: string };
}

interface ApiResponse<T> {
  status: string;
  message?: string;
  data?: T;
}

function mapAdvisor(data: ApiAdvisor): Advisor {
  const name = data.full_name || data.users.email.split("@")[0];

  return {
    id: data.advisor_id,
    initials: name
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase(),
    name,
    title: data.qualifications || "Tax Advisor",
    specialization: data.specialization,
    years: data.experience_years,
    location: data.location,
    about: data.about,
    phone: data.phone,
    email: data.users.email,
    services: data.services,
    profilePictureUrl: data.profile_picture_url,
  };
}

async function request<T>(path: string): Promise<T> {
  const token = getAccessToken();

  if (!token) {
    throw new Error("Please sign in again to view advisors.");
  }

  const response = await fetch(
    `${import.meta.env.VITE_API_BASE_URL}/api/advisors${path}`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  const result = (await response.json()) as ApiResponse<T>;

  if (!response.ok) {
    throw new Error(result.message || "Unable to load advisors.");
  }

  if (result.data === undefined) {
    throw new Error("The server returned no advisor data.");
  }

  return result.data;
}

export async function getAdvisors(): Promise<Advisor[]> {
  const data = await request<ApiAdvisor[]>("");
  return data.map(mapAdvisor);
}

export async function getAdvisor(id: string): Promise<Advisor> {
  const data = await request<ApiAdvisor>(`/${encodeURIComponent(id)}`);
  return mapAdvisor(data);
}