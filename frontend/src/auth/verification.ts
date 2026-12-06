export async function resendVerificationEmail(email: string): Promise<string> {
  const response = await fetch(
    `${import.meta.env.VITE_API_BASE_URL}/api/auth/resend-verification`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim() }),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to resend verification email.");
  }

  return result.message as string;
}