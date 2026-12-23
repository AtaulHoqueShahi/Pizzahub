import Link from "next/link";
import { Suspense } from "react";
import FeaturedMenu from "./components/FeaturedMenu";

const categories = [
  { name: "Classic Pizzas", icon: "🍕" },
  { name: "Vegetarian Pizzas", icon: "🥦" },
  { name: "Meat Lovers", icon: "🥩" },
  { name: "Specialty / Gourmet Pizzas", icon: "🧀" },
  { name: "Sides & Appetizers", icon: "🍟" },
  { name: "Beverages & Desserts", icon: "🍨" },
];

export default function Home() {
  return (
    <main>
      <section className="bg-[#fff0d8]">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-6 py-16 md:grid-cols-2 md:py-24">
          <div>
            <p className="mb-4 text-sm font-bold uppercase tracking-widest text-red-700">
              Fresh from local kitchens
            </p>

            <h1 className="text-5xl font-black leading-tight text-red-900 md:text-7xl">
              Your next favorite pizza awaits.
            </h1>

            <p className="mt-5 max-w-lg text-lg leading-8 text-stone-700">
              Explore pizza menus from local restaurants and find
              something delicious for every craving.
            </p>

            <Link
              href="/menu"
              className="mt-8 inline-block rounded-full bg-red-700 px-7 py-3 font-bold text-white hover:bg-red-800"
            >
              Explore Pizza Menu →
            </Link>
          </div>

          <div
            aria-hidden="true"
            className="flex min-h-56 items-center justify-center rounded-[3rem] bg-orange-200 text-[140px] md:min-h-96 md:text-[240px]"
          >
            🍕
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-14">
        <h2 className="mb-6 text-3xl font-black text-red-900">
          Featured Pizzas
        </h2>

        <Suspense fallback={<p>Loading pizzas...</p>}>
          <FeaturedMenu />
        </Suspense>
      </section>

      <section className="bg-[#ffedd5]">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <h2 className="text-3xl font-black text-red-900">
            Explore Categories
          </h2>

          <p className="mt-2 text-stone-700">
            Find your favorite pizza by category.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
            {categories.map((category) => (
              <Link
                key={category.name}
                href={`/menu?category=${encodeURIComponent(category.name)}`}
                className="rounded-2xl border border-orange-200 bg-white p-6 text-center transition hover:bg-orange-100"
              >
                <span className="block text-5xl" aria-hidden="true">
                  {category.icon}
                </span>

                <h3 className="mt-3 font-bold text-red-900">
                  {category.name}
                </h3>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-14">
        <h2 className="text-3xl font-black text-red-900">
          Why Choose PizzaHub?
        </h2>

        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {[
            ["Local Restaurants", "Discover pizza menus near you."],
            ["Easy Browsing", "Explore categories and search for pizzas."],
            ["Clear Pricing", "See menu prices before choosing."],
          ].map(([title, description]) => (
            <article
              key={title}
              className="rounded-2xl border border-orange-200 bg-white p-6"
            >
              <h3 className="text-xl font-bold text-red-800">
                {title}
              </h3>

              <p className="mt-2 text-stone-600">
                {description}
              </p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}