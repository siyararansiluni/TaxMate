import { useState, type FormEvent } from "react";
import { completePasswordReset } from "../auth/password-reset";

function PasswordVisibilityIcon({ visible }: { visible: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      {visible ? (
        <>
          <path d="M3 3l18 18" />
          <path d="M10.6 10.6a2 2 0 002.8 2.8" />
          <path d="M9.9 5.2A10.7 10.7 0 0112 5c5 0 8.3 4.5 9 7-.2.8-.8 1.8-1.6 2.8" />
          <path d="M6.2 6.2C4.1 7.5 2.6 9.7 2 12c.7 2.5 4 7 10 7 1.1 0 2.1-.2 3-.5" />
        </>
      ) : (
        <>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );
}

export default function PasswordResetModal({
  token,
  onClose,
}: {
  token: string;
  onClose: () => void;
}) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      setMessage(await completePasswordReset(token, password));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reset the password."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-password-title"
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
      >
        <h2
          id="reset-password-title"
          className="text-xl font-extrabold text-slate-900"
        >
          Reset Password
        </h2>

        {message ? (
          <div className="mt-5 text-center">
            <p role="status" className="text-green-700">
              {message}
            </p>

            <button
              type="button"
              onClick={onClose}
              className="mt-5 rounded-full bg-blue-700 px-6 py-2 font-semibold text-white"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="flex items-center rounded-full border border-slate-300 px-5 focus-within:border-blue-500">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="New password"
                aria-label="New password"
                autoComplete="new-password"
                required
                className="min-w-0 flex-1 bg-transparent py-3 outline-none"
              />

              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="text-slate-500 hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-300"
              >
                <PasswordVisibilityIcon visible={showPassword} />
              </button>
            </div>

            <div className="flex items-center rounded-full border border-slate-300 px-5 focus-within:border-blue-500">
              <input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Confirm new password"
                aria-label="Confirm new password"
                autoComplete="new-password"
                required
                className="min-w-0 flex-1 bg-transparent py-3 outline-none"
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword((visible) => !visible)
                }
                aria-label={
                  showConfirmPassword
                    ? "Hide confirmation password"
                    : "Show confirmation password"
                }
                aria-pressed={showConfirmPassword}
                className="text-slate-500 hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-300"
              >
                <PasswordVisibilityIcon visible={showConfirmPassword} />
              </button>
            </div>

            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-blue-700 py-3 font-semibold text-white disabled:opacity-60"
            >
              {submitting ? "Saving..." : "Change password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}