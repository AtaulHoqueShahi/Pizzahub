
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

type JwtPayload = {
  sub?: string;
};

function getJwtSubject(token: string): string | null {
  try {
    const payloadPart = token.split(".")[1];

    if (!payloadPart) {
      return null;
    }

    const base64 = payloadPart
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const padded = base64.padEnd(
      Math.ceil(base64.length / 4) * 4,
      "="
    );

    const binary = window.atob(padded);

    const bytes = Uint8Array.from(
      binary,
      (character) => character.charCodeAt(0)
    );

    const payload = JSON.parse(
      new TextDecoder().decode(bytes)
    ) as JwtPayload;

    return typeof payload.sub === "string"
      ? payload.sub
      : null;
  } catch {
    return null;
  }
}

async function getUserToken(
  expectedUserId: string
): Promise<string> {
  const { data, error } = await authClient.token();

  if (error || !data?.token) {
    throw new Error(
      "Unable to retrieve authentication token."
    );
  }

  const tokenSubject = getJwtSubject(data.token);

  if (!tokenSubject) {
    throw new Error(
      "Unable to verify your authentication token."
    );
  }

  if (tokenSubject !== expectedUserId) {
    throw new Error(
      "Your session and authentication token do not match. Please log out and sign in again."
    );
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
      setError("");

      // Get the current logged-in session.
      const sessionResult = await authClient.getSession();

      if (
        sessionResult.error ||
        !sessionResult.data?.user
      ) {
        router.replace("/login");
        return;
      }

      const sessionUserId = sessionResult.data.user.id;

      if (!sessionUserId) {
        throw new Error(
          "Unable to identify your logged-in account."
        );
      }

      // Get JWT and verify that it belongs to this session.
      const token = await getUserToken(sessionUserId);

      // Retrieve profile from backend.
      const response = await fetch(
        `${API_URL}/api/users/me`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          credentials: "include",
          cache: "no-store",
        }
      );

      const result: ProfileResponse = await response.json();

      if (
        !response.ok ||
        !result.success ||
        !result.user
      ) {
        throw new Error(
          result.message || "Failed to load profile."
        );
      }

      // Never display another account's profile.
      if (result.user.id !== sessionUserId) {
        throw new Error(
          "The server returned a different account. Please log out and sign in again."
        );
      }

      setProfile(result.user);
      setName(result.user.name || "");
      setImage(result.user.image || "");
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
    void loadProfile();
  }, [loadProfile]);

  const handleReset = () => {
    if (!profile) return;

    setName(profile.name || "");
    setImage(profile.image || "");
    setError("");
    setNotice("");
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!profile) return;

    const cleanName = name.trim();
    const cleanImage = image.trim();

    if (
      cleanName.length < 2 ||
      cleanName.length > 50
    ) {
      setError(
        "Name must be between 2 and 50 characters."
      );
      return;
    }

    if (cleanImage) {
      try {
        const imageURL = new URL(cleanImage);

        if (
          !["http:", "https:"].includes(imageURL.protocol)
        ) {
          throw new Error("Invalid image URL");
        }
      } catch {
        setError(
          "Please provide a valid profile image URL."
        );
        return;
      }
    }

    try {
      setSaving(true);
      setError("");
      setNotice("");

      // Confirm that the current session is still the same account.
      const sessionResult = await authClient.getSession();

      if (
        sessionResult.error ||
        !sessionResult.data?.user
      ) {
        router.replace("/login");
        return;
      }

      const sessionUserId = sessionResult.data.user.id;

      if (sessionUserId !== profile.id) {
        throw new Error(
          "Your logged-in account has changed. Please reload the page."
        );
      }

      // Retrieve a JWT belonging to the same account.
      const token = await getUserToken(profile.id);

      const response = await fetch(
        `${API_URL}/api/users/me`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          credentials: "include",
          cache: "no-store",
          body: JSON.stringify({
            name: cleanName,
            image: cleanImage || null,
          }),
        }
      );

      const result: ProfileResponse = await response.json();

      if (
        !response.ok ||
        !result.success ||
        !result.user
      ) {
        throw new Error(
          result.message || "Failed to update profile."
        );
      }

      if (result.user.id !== profile.id) {
        throw new Error(
          "The server returned a different account while updating your profile."
        );
      }

      setProfile(result.user);
      setName(result.user.name || "");
      setImage(result.user.image || "");

      setNotice(
        "Your profile has been updated successfully."
      );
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

  const dashboardHref =
    profile?.role?.toLowerCase() === "admin"
      ? "/dashboard/admin"
      : profile?.role?.toLowerCase() === "vendor"
        ? "/dashboard/vendor"
        : "/dashboard/customer";

  const initials =
    profile?.name
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "U";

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
            className="mt-5 rounded-xl bg-red-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-900"
          >
            Try Again
          </button>

          <div className="mt-4">
            <Link
              href="/"
              className="text-sm font-semibold text-stone-600 hover:text-red-800"
            >
              Back to PizzaHub
            </Link>
          </div>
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

          <p className="mt-5 text-sm font-bold uppercase tracking-[0.2em] text-orange-700">
            Account settings
          </p>

          <h1 className="mt-2 text-3xl font-black text-stone-900 sm:text-4xl">
            Profile Settings
          </h1>

          <p className="mt-3 text-sm leading-6 text-stone-600">
            Manage your PizzaHub account information and
            profile image.
          </p>
        </div>

        {/* PROFILE CARD */}
        <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">

          {/* ACCOUNT INFORMATION */}
          <div className="flex flex-col gap-5 border-b border-stone-200 p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-red-100 text-2xl font-black text-red-800">
              {profile.image ? (
                <img
                  src={profile.image}
                  alt={profile.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </div>

            <div className="min-w-0">
              <h2 className="break-words text-xl font-black text-stone-900">
                {profile.name}
              </h2>

              <p className="mt-1 break-all text-sm text-stone-500">
                {profile.email}
              </p>

              <span className="mt-3 inline-flex rounded-full bg-orange-100 px-3 py-1 text-xs font-bold capitalize text-orange-800">
                {profile.role}
              </span>
            </div>
          </div>

          {/* PROFILE FORM */}
          <form
            onSubmit={handleSubmit}
            className="space-y-6 p-6 sm:p-8"
          >
            <div>
              <label
                htmlFor="fullName"
                className="mb-2 block text-sm font-bold text-stone-800"
              >
                Full Name
              </label>

              <input
                id="fullName"
                type="text"
                value={name}
                onChange={(event) =>
                  setName(event.target.value)
                }
                minLength={2}
                maxLength={50}
                required
                className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-red-700 focus:ring-2 focus:ring-red-100"
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-bold text-stone-800"
              >
                Email Address
              </label>

              <input
                id="email"
                type="email"
                value={profile.email}
                readOnly
                className="w-full cursor-not-allowed rounded-xl border border-stone-200 bg-stone-100 px-4 py-3 text-sm text-stone-500 outline-none"
              />

              <p className="mt-2 text-xs text-stone-500">
                Your email address is read-only.
              </p>
            </div>

            <div>
              <label
                htmlFor="accountRole"
                className="mb-2 block text-sm font-bold text-stone-800"
              >
                Account Role
              </label>

              <input
                id="accountRole"
                type="text"
                value={profile.role}
                readOnly
                className="w-full cursor-not-allowed rounded-xl border border-stone-200 bg-stone-100 px-4 py-3 text-sm capitalize text-stone-500 outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profileImage"
                className="mb-2 block text-sm font-bold text-stone-800"
              >
                Profile Image URL
              </label>

              <input
                id="profileImage"
                type="url"
                value={image}
                onChange={(event) =>
                  setImage(event.target.value)
                }
                className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-red-700 focus:ring-2 focus:ring-red-100"
                placeholder="https://example.com/image.jpg"
              />

              <p className="mt-2 text-xs leading-5 text-stone-500">
                Paste a publicly accessible image URL.
                Leave it empty to remove your profile image.
              </p>
            </div>

            {/* SUCCESS MESSAGE */}
            {notice && (
              <div
                role="status"
                className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800"
              >
                {notice}
              </div>
            )}

            {/* ERROR MESSAGE */}
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
              >
                {error}
              </div>
            )}

            {/* ACTION BUTTONS */}
            <div className="flex flex-col gap-3 border-t border-stone-200 pt-6 sm:flex-row sm:items-center">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-red-800 px-6 py-3 text-sm font-bold text-white transition hover:bg-red-900 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                onClick={handleReset}
                disabled={saving}
                className="rounded-xl border border-stone-300 bg-white px-6 py-3 text-sm font-bold text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Reset
              </button>

              <Link
                href={dashboardHref}
                className="text-center text-sm font-bold text-red-800 transition hover:text-red-950 sm:ml-auto"
              >
                Back to Dashboard →
              </Link>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
