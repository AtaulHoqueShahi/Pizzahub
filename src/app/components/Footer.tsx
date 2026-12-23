import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-red-950 text-orange-50">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <Link href="/" className="text-3xl font-black">
              🍕 PizzaHub
            </Link>

            <p className="mt-3 leading-7 text-orange-100">
              Discover delicious pizzas from local restaurants
              all in one place.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold">Quick Links</h2>

            <div className="mt-3 flex flex-col gap-2 text-orange-100">
              <Link href="/" className="hover:underline">
                Home
              </Link>

              <Link href="/menu" className="hover:underline">
                Browse Menu
              </Link>
            </div>
          </div>

          <div>
            <h2 className="text-lg font-bold">Contact</h2>

            <p className="mt-3 text-orange-100">
              Dhaka, Bangladesh
            </p>
          </div>
        </div>

        <div className="mt-10 border-t border-red-800 pt-5 text-sm text-orange-200">
          © 2026 PizzaHub. All rights reserved.
        </div>
      </div>
    </footer>
  );
}