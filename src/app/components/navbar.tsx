import Link from "next/link";

export default function Navbar() {
  return (
    <nav className="border-b border-orange-200 bg-[#fff8ed]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5">
        <Link href="/" className="text-2xl font-black text-red-800">
          🍕 PizzaHub
        </Link>

        <div className="flex items-center gap-5 font-medium text-stone-700">
          <Link href="/" className="hover:text-red-700">
            Home
          </Link>

          <Link href="/menu" className="hover:text-red-700">
            Browse Menu
          </Link>
        </div>
      </div>
    </nav>
  );
}