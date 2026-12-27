"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import API_URL from "../../lib/api";
import { authClient } from "../../lib/auth-client";

type Profile = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  createdAt: string | null;
};

type ProfileResponse = {
  success: boolean;
  message?: string;
  user?: Profile;
};

async function getUserToken(): Promise<string> {
  const response = await fetch("/api/auth/token", {
    credentials: "include",
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok || !data.token) {
    throw new Error("Unable to retrieve authentication token.");
  }

  return data.token;
}

export default function ProfilePage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [image, setImage] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadProfile = useCallback(async () => {
    try {
      const sessionResult = await authClient.getSession();

      if (sessionResult.error || !sessionResult.data?.user) {
        router.replace("/login");
        return;
      }

      const token = await getUserToken();

      const response = await fetch(`${API_URL}/api/users/me`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        credentials: "include",
        cache: "no-store",
      });

      const result: ProfileResponse = await response.json();

      if (!response.ok || !result.success || !result.user) {
        throw new Error(
          result.message || "Failed to load profile."
        );
      }

      setProfile(result.user);
      setName(result.user.name || "");
      setImage(result.user.image || "");
      setError("");
    } catch (err) {
      console.error("Load profile error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your profile."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (active) {
        void loadProfile();
      }
    });

    return () => {
      active = false;
    };
  }, [loadProfile]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const cleanName = name.trim();
    const cleanImage = image.trim();

    if (cleanName.length < 2 || cleanName.length > 50) {
      setError("Name must be between 2 and 50 characters.");
      return;
    }

    if (cleanImage) {
      try {
        const imageURL = new URL(cleanImage);

        if (!["http:", "https:"].includes(imageURL.protocol)) {
          throw new Error("Invalid image URL");
        }
      } catch {
        setError("Please provide a valid profile image URL.");
        return;
      }
    }

    try {
      setSaving(true);
      setError("");
      setNotice("");

      const token = await getUserToken();

      const response = await fetch(`${API_URL}/api/users/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        credentials: "include",
        body: JSON.stringify({
          name: cleanName,
          image: cleanImage || null,
        }),
      });

      const result: ProfileResponse = await response.json();

      if (!response.ok || !result.success || !result.user) {
        throw new Error(
          result.message || "Failed to update profile."
        );
      }

      setProfile((previous) =>
        previous
          ? {
              ...previous,
              ...result.user,
            }
          : result.user!
      );

      setName(result.user.name || "");
      setImage(result.user.image || "");

      setNotice("Your profile has been updated successfully.");
    } catch (err) {
      console.error("Update profile error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update your profile."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#faf7f2] px-5">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-orange-200 border-t-red-800" />
          <p className="mt-4 text-sm text-stone-600">
            Loading your profile...
          </p>
        </div>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#faf7f2] px-5">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-7 text-center shadow-sm">
          <h1 className="text-xl font-black text-red-950">
            Unable to load profile
          </h1>

          <p className="mt-3 text-sm text-red-700">
            {error || "Please try again."}
          </p>

          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError("");
              void loadProfile();
            }}
            className="mt-5 rounded-xl bg-red-800 px-5 py-3 text-sm font-bold text-white hover:bg-red-900"
          >
            Try Again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#faf7f2] px-5 py-10">
      <div className="mx-auto max-w-4xl">

        {/* HEADER */}
        <div className="mb-7">
          <Link
            href="/"
            className="text-sm font-bold text-red-800 hover:text-red-950"
          >
            ← Back to PizzaHub
          </Link>

          <p className="mt-6 text-sm font-bold uppercase tracking-widest text-orange-700">
            Account settings
          </p>

          <h1 className="mt-2 text-3xl font-black text-red-950 md:text-4xl">
            Profile Settings
          </h1>

          <p className="mt-3 text-sm leading-6 text-stone-600">
            Manage your PizzaHub account information and profile image.
          </p>
        </div>

        {/* PROFILE CARD */}
        <section className="overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-sm">

          <div className="bg-[#fff0dc] p-7 md:p-9">
            <div className="flex flex-wrap items-center gap-5">

              {image.trim() ? (
                <img
                  src={image.trim()}
                  alt="Profile preview"
                  referrerPolicy="no-referrer"
                  className="h-20 w-20 rounded-full border-4 border-white bg-white object-cover shadow-sm"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-orange-100 text-3xl font-black text-red-900 shadow-sm">
                  {name.trim().charAt(0).toUpperCase() || "U"}
                </div>
              )}

              <div>
                <h2 className="text-xl font-black text-red-950">
                  {profile.name || "PizzaHub User"}
                </h2>

                <p className="mt-1 text-sm text-stone-600">
                  {profile.email}
                </p>

                <span className="mt-3 inline-flex rounded-full bg-white px-3 py-1 text-xs font-bold capitalize text-red-800">
                  {profile.role}
                </span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 p-6 md:p-9">

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
              >
                {error}
              </div>
            )}

            {notice && (
              <div
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
              >
                {notice}
              </div>
            )}

            {/* NAME */}
            <div>
              <label
                htmlFor="profile-name"
                className="mb-2 block text-sm font-bold text-stone-700"
              >
                Full Name
              </label>

              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                minLength={2}
                maxLength={50}
                required
                placeholder="Enter your full name"
                className="w-full rounded-xl border border-orange-200 bg-white px-4 py-3 text-sm text-stone-800 outline-none transition focus:border-red-700 focus:ring-2 focus:ring-red-100"
              />
            </div>

            {/* EMAIL */}
            <div>
              <label
                htmlFor="profile-email"
                className="mb-2 block text-sm font-bold text-stone-700"
              >
                Email Address
              </label>

              <input
                id="profile-email"
                type="email"
                value={profile.email}
                readOnly
                className="w-full cursor-not-allowed rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-500 outline-none"
              />

              <p className="mt-2 text-xs text-stone-500">
                Your email address is read-only.
              </p>
            </div>

            {/* ROLE */}
            <div>
              <label
                htmlFor="profile-role"
                className="mb-2 block text-sm font-bold text-stone-700"
              >
                Account Role
              </label>

              <input
                id="profile-role"
                type="text"
                value={profile.role}
                readOnly
                className="w-full cursor-not-allowed rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm capitalize text-stone-500 outline-none"
              />
            </div>

            {/* IMAGE URL */}
            <div>
              <label
                htmlFor="profile-image"
                className="mb-2 block text-sm font-bold text-stone-700"
              >
                Profile Image URL
              </label>

              <input
                id="profile-image"
                type="url"
                value={image}
                onChange={(event) => setImage(event.target.value)}
                placeholder="https://example.com/profile-image.jpg"
                className="w-full rounded-xl border border-orange-200 bg-white px-4 py-3 text-sm text-stone-800 outline-none transition focus:border-red-700 focus:ring-2 focus:ring-red-100"
              />

              <p className="mt-2 text-xs leading-5 text-stone-500">
                Paste a publicly accessible image URL. Leave it empty to remove your profile image.
              </p>
            </div>

            {/* ACTIONS */}
            <div className="flex flex-wrap items-center gap-3 border-t border-orange-100 pt-6">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-red-800 px-7 py-3 text-sm font-bold text-white transition hover:bg-red-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setName(profile.name || "");
                  setImage(profile.image || "");
                  setError("");
                  setNotice("");
                }}
                disabled={saving}
                className="rounded-xl border border-orange-200 px-6 py-3 text-sm font-bold text-stone-700 transition hover:bg-orange-50 disabled:opacity-50"
              >
                Reset
              </button>

              <Link
                href={
                  profile.role === "admin"
                    ? "/dashboard/admin"
                    : profile.role === "vendor"
                      ? "/dashboard/vendor"
                      : "/dashboard/customer"
                }
                className="ml-auto text-sm font-bold text-red-800 hover:text-red-950"
              >
                Back to Dashboard →
              </Link>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}