import { createContext } from "react";
import type { Role } from "../data/mockUsers";

export interface TaxMateUser {
  user_id: string;
  email: string;
  roles: Role[];
  taxpayer_profile: {
    full_name: string;
  } | null;
  advisor_profile: {
    full_name: string | null;
    qualifications: string | null;
    experience_years: number | null;
  } | null;
}

export interface AuthContextType {
  user: TaxMateUser | null;
  isLoading: boolean;
  error: string | null;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);