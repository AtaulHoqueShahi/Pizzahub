
"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { authClient } from "../../lib/auth-client";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");

    const urlParams = new URLSearchParams(window.location.search);

    const token = urlParams.get("token");
    const linkError = urlParams.get("error");

    if (linkError || !token) {
      setError(
        "This password reset link is invalid or expired. Please request a new link."
      );
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const { error: resetError } = await authClient.resetPassword({
        newPassword: password,
        token,
      });

      if (resetError) {
        setError(
          resetError.message ||
          "Unable to reset your password. The link may have expired."
        );
        return;
      }

      setSuccess(true);
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      console.error("Reset password error:", err);

      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#faf7f2] px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-orange-100 bg-white p-7 shadow-lg sm:p-9">

        <div className="mb-8 text-center">
          <Link
            href="/"
            className="text-3xl font-black tracking-tight text-red-900"
          >
            PizzaHub
          </Link>

          <h1 className="mt-6 text-3xl font-black text-red-950">
            Reset Password
          </h1>

          <p className="mt-3 text-sm leading-6 text-stone-600">
            Create a new password for your PizzaHub account.
          </p>
        </div>

        {success ? (
          <div
            role="status"
            className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5"
          >
            <div className="text-3xl">✓</div>

            <h2 className="mt-3 font-bold text-emerald-900">
              Password Reset Successful!
            </h2>

            <p className="mt-2 text-sm leading-6 text-emerald-800">
              Your password has been updated. You can now login
              using your new password.
            </p>

            <Link
              href="/login"
              className="mt-5 block rounded-xl bg-red-800 px-5 py-3 text-center font-bold text-white transition hover:bg-red-900"
            >
              Go to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-semibold text-stone-700"
              >
                New Password
              </label>

              <input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter new password"
                autoComplete="new-password"
                minLength={8}
                required
                className="w-full rounded-xl border border-orange-200 px-4 py-3 outline-none transition focus:border-red-700"
              />
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="mb-2 block text-sm font-semibold text-stone-700"
              >
                Confirm New Password
              </label>

              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(event) =>
                  setConfirmPassword(event.target.value)
                }
                placeholder="Confirm new password"
                autoComplete="new-password"
                minLength={8}
                required
                className="w-full rounded-xl border border-orange-200 px-4 py-3 outline-none transition focus:border-red-700"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-red-800 px-5 py-3.5 font-bold text-white transition hover:bg-red-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Updating Password..." : "Reset Password"}
            </button>
          </form>
        )}

        {!success && (
          <Link
            href="/login"
            className="mt-7 block text-center text-sm font-semibold text-red-800 underline"
          >
            Back to Login
          </Link>
        )}
      </section>
    </main>
  );
}
