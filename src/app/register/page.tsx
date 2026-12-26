"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { authClient } from "../../lib/auth-client";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const { data, error: authError } =
        await authClient.signUp.email({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        });

      if (authError) {
        setError(authError.message || "Registration failed.");
        return;
      }

      if (!data) {
        setError("Registration could not be completed.");
        return;
      }

      router.replace("/dashboard/customer");
      router.refresh();
    } catch (err) {
      console.error("Registration error:", err);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Register or Login using Google
  const handleGoogleRegister = async () => {
    setError("");
    setGoogleLoading(true);

    try {
      const { error: socialError } =
        await authClient.signIn.social({
          provider: "google",
          callbackURL:
            "https://pizzahub-tau.vercel.app/auth/callback",
          errorCallbackURL:
            "https://pizzahub-tau.vercel.app/register",
        });

      if (socialError) {
        setError(
          socialError.message ||
            "Google registration failed. Please try again."
        );

        setGoogleLoading(false);
      }
    } catch (err) {
      console.error("Google registration error:", err);

      setError("Unable to start Google registration.");
      setGoogleLoading(false);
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
            Create Account
          </h1>

          <p className="mt-2 text-sm text-stone-600">
            Join PizzaHub and explore your favorite food.
          </p>
        </div>

        {/* Email Registration */}
        <form onSubmit={handleSubmit} className="space-y-5">

          <div>
            <label
              htmlFor="name"
              className="mb-2 block text-sm font-semibold text-stone-700"
            >
              Full Name
            </label>

            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              autoComplete="name"
              maxLength={100}
              required
              className="w-full rounded-xl border border-orange-200 px-4 py-3 outline-none transition focus:border-red-700"
            />
          </div>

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
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              autoComplete="email"
              required
              className="w-full rounded-xl border border-orange-200 px-4 py-3 outline-none transition focus:border-red-700"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-semibold text-stone-700"
            >
              Password
            </label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
              className="w-full rounded-xl border border-orange-200 px-4 py-3 outline-none transition focus:border-red-700"
            />
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-2 block text-sm font-semibold text-stone-700"
            >
              Confirm Password
            </label>

            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Enter password again"
              autoComplete="new-password"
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
            disabled={loading || googleLoading}
            className="w-full rounded-xl bg-red-800 px-5 py-3.5 font-bold text-white transition hover:bg-red-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>

        </form>

        {/* Divider */}
        <div className="my-6 flex items-center gap-4">
          <div className="h-px flex-1 bg-orange-100" />

          <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
            Or continue with
          </span>

          <div className="h-px flex-1 bg-orange-100" />
        </div>

        {/* Google Registration */}
        <button
          type="button"
          onClick={() => void handleGoogleRegister()}
          disabled={loading || googleLoading}
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-orange-200 bg-white px-5 py-3.5 font-bold text-stone-700 transition hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {googleLoading ? (
            <span>Redirecting to Google...</span>
          ) : (
            <>
              <svg
                width="20"
                height="20"
                viewBox="0 0 48 48"
                aria-hidden="true"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.75 7.18l7.73 6C44.42 37.85 46.98 31.8 46.98 24.55Z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59A14.5 14.5 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19Z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.14 1.44-4.89 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
                />
              </svg>

              <span>Continue with Google</span>
            </>
          )}
        </button>

        <p className="mt-7 text-center text-sm text-stone-600">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-bold text-red-800 underline"
          >
            Login
          </Link>
        </p>

        <Link
          href="/"
          className="mt-5 block text-center text-sm font-medium text-stone-500 hover:text-red-800"
        >
          ← Back to Home
        </Link>

      </section>
    </main>
  );
}