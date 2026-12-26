
"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { authClient } from "../../lib/auth-client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setSuccess(false);
    setLoading(true);

    try {
      const { error: resetError } =
        await authClient.requestPasswordReset({
          email: email.trim().toLowerCase(),
          redirectTo: `${window.location.origin}/reset-password`,
        });

      if (resetError) {
        setError(
          resetError.message || "Unable to process your request."
        );
        return;
      }

      setSuccess(true);
    } catch (err) {
      console.error("Password reset request error:", err);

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
            Forgot Password?
          </h1>

          <p className="mt-3 text-sm leading-6 text-stone-600">
            Enter your registered email address. If an account exists,
            we will send you a password reset link.
          </p>
        </div>

        {success ? (
          <div
            role="status"
            className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5"
          >
            <h2 className="font-bold text-emerald-900">
              Request submitted
            </h2>

            <p className="mt-2 text-sm leading-6 text-emerald-800">
              Check your email inbox and spam folder for the
              password reset link.
            </p>

            <p className="mt-3 break-all text-sm font-semibold text-emerald-900">
              {email}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-stone-700"
              >
                Email Address
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your registered email"
                autoComplete="email"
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
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>
        )}

        <Link
          href="/login"
          className="mt-7 block text-center text-sm font-semibold text-red-800 underline"
        >
          Back to Login
        </Link>

      </section>
    </main>
  );
}

