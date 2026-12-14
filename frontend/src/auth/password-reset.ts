export async function completePasswordReset(
  token: string,
  password: string
): Promise<string> {
  const response = await fetch(
    `${import.meta.env.VITE_API_BASE_URL}/api/auth/reset-password`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    }
  );

  const result = (await response.json()) as { message?: string };

  if (!response.ok) {
    throw new Error(result.message || "Unable to reset the password.");
  }

  return result.message || "Password reset successfully.";
}