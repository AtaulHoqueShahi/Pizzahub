
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import API_URL from "../../lib/api";
import { authClient } from "../../lib/auth-client";

type SubscriptionResponse = {
  success: boolean;
  message?: string;
  isPremium?: boolean;
  subscription?: {
    status?: string;
  } | null;
};

type TokenResponse = {
  token?: string;
};

async function getAuthToken(): Promise<string> {
  const response = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  const data: TokenResponse = await response.json();

  if (!response.ok || !data.token) {
    throw new Error("Unable to retrieve authentication token.");
  }

  return data.token;
}

export default function PaymentSuccessPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [isPremium, setIsPremium] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [error, setError] = useState("");

  const verifySubscription = useCallback(async () => {
    setLoading(true);
    setError("");
    setAccessDenied(false);

    try {
      const sessionResult = await authClient.getSession();

      if (
        sessionResult.error ||
        !sessionResult.data?.user
      ) {
        router.replace("/login");
        return;
      }

      const token = await getAuthToken();

      const response = await fetch(
        `${API_URL}/api/vendor/subscription/status`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      const result: SubscriptionResponse = await response.json();

      if (response.status === 403) {
        setAccessDenied(true);
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to verify subscription."
        );
      }

      // Trust only the subscription status verified by the server.
      setIsPremium(result.isPremium === true);
    } catch (err) {
      console.error("Payment verification error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to verify your subscription."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void verifySubscription();
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [verifySubscription]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#faf7f2] px-5 py-12">
      <section className="w-full max-w-xl rounded-3xl border border-orange-100 bg-white p-7 text-center shadow-sm md:p-10">

        <Link
          href="/"
          className="text-2xl font-black text-red-950"
        >
          PizzaHub
        </Link>

        {loading ? (
          <div className="py-12">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-orange-200 border-t-red-800" />

            <h1 className="mt-6 text-2xl font-black text-red-950">
              Verifying Subscription
            </h1>

            <p className="mt-3 text-sm leading-6 text-stone-600">
              Checking your subscription status with the server.
            </p>
          </div>
        ) : accessDenied ? (
          <div className="py-10">
            <div className="text-5xl">🔒</div>

            <h1 className="mt-5 text-2xl font-black text-red-950">
              Vendor Access Required
            </h1>

            <p className="mt-3 text-sm leading-6 text-stone-600">
              This page is available only to authenticated vendor accounts.
            </p>

            <Link
              href="/"
              className="mt-7 inline-flex rounded-xl bg-red-800 px-6 py-3 font-bold text-white hover:bg-red-900"
            >
              Go Home
            </Link>
          </div>
        ) : error ? (
          <div className="py-10">
            <div className="text-5xl">⚠️</div>

            <h1 className="mt-5 text-2xl font-black text-red-950">
              Verification Unavailable
            </h1>

            <p
              role="alert"
              className="mt-3 text-sm leading-6 text-red-700"
            >
              {error}
            </p>

            <button
              type="button"
              onClick={() => void verifySubscription()}
              className="mt-7 rounded-xl bg-red-800 px-6 py-3 font-bold text-white hover:bg-red-900"
            >
              Check Again
            </button>
          </div>
        ) : isPremium ? (
          <div className="py-10">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-4xl">
              ✓
            </div>

            <h1 className="mt-6 text-3xl font-black text-red-950">
              Premium Activated!
            </h1>

            <p className="mt-3 leading-7 text-stone-600">
              Your subscription has been verified by the server.
              Your PizzaHub Premium benefits are now active.
            </p>

            <Link
              href="/dashboard/vendor"
              className="mt-8 inline-flex rounded-xl bg-red-800 px-7 py-3 font-bold text-white transition hover:bg-red-900"
            >
              Go to Vendor Dashboard
            </Link>
          </div>
        ) : (
          <div className="py-10">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-orange-100 text-4xl">
              ⏳
            </div>

            <h1 className="mt-6 text-3xl font-black text-red-950">
              Premium Not Active Yet
            </h1>

            <p className="mt-3 leading-7 text-stone-600">
              The server has not confirmed an active Premium
              subscription for this account. If you recently
              completed checkout, access will update only after
              the server verifies the payment through the Stripe
              webhook.
            </p>

            <button
              type="button"
              onClick={() => void verifySubscription()}
              className="mt-7 rounded-xl bg-red-800 px-6 py-3 font-bold text-white hover:bg-red-900"
            >
              Check Subscription Again
            </button>

            <div>
              <Link
                href="/dashboard/vendor"
                className="mt-5 inline-flex text-sm font-bold text-red-800 underline underline-offset-4"
              >
                Return to Vendor Dashboard
              </Link>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
