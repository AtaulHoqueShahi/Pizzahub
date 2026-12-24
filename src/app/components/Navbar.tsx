import Link from "next/link";
import ThemeToggle from "./ThemeToggle";

const links = [
  { label: "Home", href: "/" },
  { label: "Browse Menu", href: "/menu" },
  { label: "Customer", href: "/dashboard/customer" },
  { label: "Vendor", href: "/dashboard/vendor" },
  { label: "Admin", href: "/dashboard/admin" },
];

export default function Navbar() {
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

          <ThemeToggle />
        </div>
      </nav>
    </header>
  );
}