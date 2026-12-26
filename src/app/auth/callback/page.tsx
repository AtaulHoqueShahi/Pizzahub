"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";

export default function GoogleAuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    let active = true;

    const completeGoogleLogin = async () => {
      try {
        const sessionResult = await authClient.getSession();

        if (!active) return;

        if (sessionResult.error || !sessionResult.data?.user) {
          router.replace("/login");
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
      } catch (error) {
        console.error("Google callback error:", error);

        if (active) {
          router.replace("/login");
        }
      }
    };

    void completeGoogleLogin();

    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#faf7f2] px-5">
      <div className="w-full max-w-sm rounded-3xl border border-orange-100 bg-white p-8 text-center shadow-lg">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-orange-200 border-t-red-800" />

        <h1 className="mt-5 text-xl font-black text-red-950">
          Completing Google Login
        </h1>

        <p className="mt-2 text-sm text-stone-600">
          Please wait while we verify your PizzaHub account.
        </p>
      </div>
    </main>
  );
}