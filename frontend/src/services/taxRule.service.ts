
import { getAccessToken } from "../auth/session";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const TAX_RULES_URL = `${API_BASE_URL}/api/admin/tax-rules`;

// Types
export interface TaxBracket {
  bracket_id: string;
  rule_id: string;
  lower_limit: number | string;
  upper_limit: number | string | null;
  tax_rate: number | string;
}

export interface TaxPeriod {
  tax_period_id: string;
  period_name: string;
}

export interface TaxRuleVersion {
  version_id: string;
  tax_period_id: string;
  version_number: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  effective_from?: string | null;
  effective_to?: string | null;
  tax_periods: TaxPeriod;
  tax_rules?: TaxRule[];
}

export interface TaxRule {
  rule_id: string;
  version_id: string;
  rule_name: string;
  rule_type: string;
  description: string | null;
  tax_rule_versions: TaxRuleVersion;
  tax_brackets: TaxBracket[];
  tax_reliefs: unknown[];
}

interface ApiResponse<T> {
  status: "success" | "error";
  message: string;
  data: T;
}

// Input Types
export interface CreateTaxRuleInput {
  version_id: string;
  rule_name: string;
  rule_type: string;
  description?: string;
}

export interface UpdateTaxRuleInput {
  rule_name?: string;
  rule_type?: string;
  description?: string;
}

export interface CreateTaxRuleVersionInput {
  tax_period_id: string;
}

export interface CreateTaxBracketInput {
  rule_id: string;
  lower_limit: number;
  upper_limit?: number | null;
  tax_rate: number;
}

export interface UpdateTaxBracketInput {
  lower_limit?: number;
  upper_limit?: number | null;
  tax_rate?: number;
}

// Common API request handler
async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getAccessToken();

  if (!token) {
    throw new Error("Please sign in as an administrator.");
  }

  const response = await fetch(`${TAX_RULES_URL}${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const result = (await response.json()) as ApiResponse<T>;

  if (!response.ok) {
    throw new Error(result.message || "Tax rules request failed.");
  }

  return result.data;
}

// ==============================
// TAX RULES
// ==============================

export async function getTaxRules(): Promise<TaxRule[]> {
  return request<TaxRule[]>("");
}

export async function getTaxRuleById(
  ruleId: string,
): Promise<TaxRule> {
  return request<TaxRule>(`/${ruleId}`);
}

export async function createTaxRule(
  data: CreateTaxRuleInput,
): Promise<TaxRule> {
  return request<TaxRule>("", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateTaxRule(
  ruleId: string,
  data: UpdateTaxRuleInput,
): Promise<TaxRule> {
  return request<TaxRule>(`/${ruleId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

// ==============================
// TAX RULE VERSIONS
// ==============================

// Get all Tax Rule Versions
export async function getTaxRuleVersions(): Promise<TaxRuleVersion[]> {
  return request<TaxRuleVersion[]>("/versions");
}

// Get Tax Rule Version by ID
export async function getTaxRuleVersionById(
  versionId: string,
): Promise<TaxRuleVersion> {
  return request<TaxRuleVersion>(`/versions/${versionId}`);
}

// Create a new Draft Tax Rule Version
export async function createTaxRuleVersion(
  data: CreateTaxRuleVersionInput,
): Promise<TaxRuleVersion> {
  return request<TaxRuleVersion>("/versions", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// Activate / Publish Tax Rule Version
export async function activateTaxRuleVersion(
  versionId: string,
): Promise<TaxRuleVersion> {
  return request<TaxRuleVersion>(
    `/versions/${versionId}/activate`,
    { method: "PATCH" },
  );
}

// ==============================
// TAX BRACKETS
// ==============================

export async function getTaxBrackets(
  ruleId: string,
): Promise<TaxBracket[]> {
  return request<TaxBracket[]>(`/${ruleId}/brackets`);
}

export async function getTaxBracketById(
  bracketId: string,
): Promise<TaxBracket> {
  return request<TaxBracket>(`/brackets/${bracketId}`);
}

export async function createTaxBracket(
  data: CreateTaxBracketInput,
): Promise<TaxBracket> {
  return request<TaxBracket>("/brackets", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateTaxBracket(
  bracketId: string,
  data: UpdateTaxBracketInput,
): Promise<TaxBracket> {
  return request<TaxBracket>(`/brackets/${bracketId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteTaxBracket(
  bracketId: string,
): Promise<void> {
  return request<void>(`/brackets/${bracketId}`, {
    method: "DELETE",
  });
}
