"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import ThemeToggle from "./ThemeToggle";
import { authClient } from "../../lib/auth-client";
import { useCart } from "../../context/CartContext";

const links = [
  { label: "Home", href: "/" },
  { label: "Browse Menu", href: "/menu" },
];

export default function Navbar() {
  const router = useRouter();
  const { totalItems } = useCart();

  const { data: session, isPending } = authClient.useSession();

  const user = session?.user;

  const role = (
    user as { role?: string } | undefined
  )?.role;

  const dashboard =
    role === "admin"
      ? { label: "Admin Dashboard", href: "/dashboard/admin" }
      : role === "vendor"
        ? { label: "Vendor Dashboard", href: "/dashboard/vendor" }
        : {
            label: "Customer Dashboard",
            href: "/dashboard/customer",
          };

  const userName = user?.name || user?.email || "User";
  const userImage = user?.image;

  const handleSignOut = async () => {
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            router.push("/login");
            router.refresh();
          },
        },
      });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <header className="sticky top-0 z-20 border-b border-orange-100 bg-[#fffdf9]">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 md:px-8"
      >
        <Link
          href="/"
          className="text-2xl font-black tracking-tight text-red-950"
        >
          PizzaHub
        </Link>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-semibold text-stone-700 transition hover:text-red-800"
            >
              {link.label}
            </Link>
          ))}

          <Link
            href="/cart"
            className="relative flex items-center gap-2 text-sm font-bold text-red-800 transition hover:text-red-950"
          >
            <span>Cart</span>

            <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-red-700 px-1.5 text-xs font-bold text-white">
              {totalItems}
            </span>
          </Link>

          {isPending ? (
            <span className="text-sm text-stone-500">
              Checking...
            </span>
          ) : user ? (
            <>
              {/* User Profile */}
              <div className="flex items-center gap-2">
                {userImage ? (
                  <img
                    src={userImage}
                    alt={`${userName}'s profile`}
                    referrerPolicy="no-referrer"
                    className="h-9 w-9 rounded-full border-2 border-orange-200 object-cover"
                  />
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-100 font-bold text-red-900">
                    {userName.charAt(0).toUpperCase()}
                  </div>
                )}

                <span className="max-w-36 truncate text-sm font-semibold text-stone-700">
                  Hi, {userName}
                </span>
              </div>

              <Link
                href="/profile"
                className="text-sm font-semibold text-stone-700 transition hover:text-red-800"
              >
                Profile Settings
              </Link>

              <Link
                href={dashboard.href}
                className="text-sm font-semibold text-red-800 transition hover:text-red-950"
              >
                {dashboard.label}
              </Link>

              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="rounded-full bg-red-700 px-5 py-2 text-sm font-bold text-white transition hover:bg-red-800"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-semibold text-stone-700 transition hover:text-red-800"
              >
                Login
              </Link>

              <Link
                href="/register"
                className="rounded-full bg-red-700 px-5 py-2 text-sm font-bold text-white transition hover:bg-red-800"
              >
                Register
              </Link>
            </>
          )}

          <ThemeToggle />
        </div>
      </nav>
    </header>
  );
}