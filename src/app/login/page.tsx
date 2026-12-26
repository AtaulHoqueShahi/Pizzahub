
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { authClient } from "../../lib/auth-client";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const { data, error: authError } =
        await authClient.signIn.email({
          email: email.trim().toLowerCase(),
          password,
          rememberMe: true,
        });

      if (authError) {
        setError(authError.message || "Login failed.");
        return;
      }

      if (!data) {
        setError("Login could not be completed.");
        return;
      }

      const sessionResult = await authClient.getSession();

      if (sessionResult.error || !sessionResult.data?.user) {
        setError("Unable to retrieve your session.");
        return;
      }

      const user = sessionResult.data.user as {
        role?: string;
      };

      const role = user.role || "customer";

      const dashboard =
        role === "admin"
          ? "/dashboard/admin"
          : role === "vendor"
            ? "/dashboard/vendor"
            : "/dashboard/customer";

      router.replace(dashboard);
      router.refresh();
    } catch (err) {
      console.error("Login error:", err);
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
            Welcome Back!
          </h1>

          <p className="mt-2 text-sm text-stone-600">
            Login to continue to PizzaHub.
          </p>
        </div>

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
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              className="w-full rounded-xl border border-orange-200 px-4 py-3 outline-none transition focus:border-red-700"
            />

            <div className="mt-3 text-right">
              <Link
                href="/forgot-password"
                className="text-sm font-semibold text-red-800 underline underline-offset-4 transition hover:text-red-950"
              >
                Forgot Password?
              </Link>
            </div>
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
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-stone-600">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-bold text-red-800 underline"
          >
            Register
          </Link>
        </p>

        <Link
          href="/"
          className="mt-5 block text-center text-sm font-medium text-stone-500 hover:text-red-800"
        >
          Back to Home
        </Link>
      </section>
    </main>
  );
}
