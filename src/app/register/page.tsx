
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

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#faf7f2] px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-orange-100 bg-white p-7 shadow-lg sm:p-9">

        <div className="mb-8 text-center">
          <Link href="/" className="text-3xl font-black tracking-tight text-red-900">
            PizzaHub
          </Link>

          <h1 className="mt-6 text-3xl font-black text-red-950">
            Create Account
          </h1>

          <p className="mt-2 text-sm text-stone-600">
            Join PizzaHub and explore your favorite food.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          <div>
            <label htmlFor="name" className="mb-2 block text-sm font-semibold text-stone-700">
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
            <label htmlFor="email" className="mb-2 block text-sm font-semibold text-stone-700">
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
            <label htmlFor="password" className="mb-2 block text-sm font-semibold text-stone-700">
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
            <label htmlFor="confirmPassword" className="mb-2 block text-sm font-semibold text-stone-700">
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
            disabled={loading}
            className="w-full rounded-xl bg-red-800 px-5 py-3.5 font-bold text-white transition hover:bg-red-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>

        </form>

        <p className="mt-7 text-center text-sm text-stone-600">
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-red-800 underline">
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
