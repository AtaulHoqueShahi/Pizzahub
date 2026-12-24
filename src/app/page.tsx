import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import FeaturedMenu from "./components/FeaturedMenu";
import HowItWorks from "./components/HowItWorks";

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
      <section className="overflow-hidden bg-[#fff4e5]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-14 md:grid-cols-2 md:py-20">
          <div className="py-4">
            <p className="inline-flex rounded-full bg-orange-100 px-4 py-2 text-sm font-bold text-red-800">
              Freshly baked, locally loved
            </p>

            <h1 className="mt-6 max-w-xl text-5xl font-black leading-[1.08] tracking-tight text-red-950 md:text-7xl">
              A better pizza night starts here.
            </h1>

            <p className="mt-6 max-w-lg text-lg leading-8 text-stone-700">
              Find your next favorite from the pizza menus of local
              restaurants around you.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/menu"
                className="rounded-full bg-red-800 px-7 py-3.5 font-bold text-white shadow-sm transition hover:bg-red-900"
              >
                Explore the menu
              </Link>

              <span className="text-sm font-medium text-stone-600">
                Good food. Nearby kitchens.
              </span>
            </div>
          </div>

          <div className="relative min-h-[300px] overflow-hidden rounded-[2rem] bg-orange-200 shadow-xl md:min-h-[470px]">
            <Image
              src="/images/margherita.jpg"
              alt="Freshly baked Margherita pizza"
              fill
              priority
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

            <div className="absolute bottom-5 left-5 rounded-2xl bg-white/95 px-5 py-4 shadow-lg">
              <p className="text-sm font-semibold text-orange-700">
                A local favorite
              </p>
              <p className="mt-1 text-lg font-black text-red-950">
                Margherita Pizza
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-bold uppercase tracking-widest text-orange-700">
              Picked for you
            </p>
            <h2 className="mt-2 text-3xl font-black text-red-950 md:text-4xl">
              Featured pizzas
            </h2>
          </div>

          <Link
            href="/menu"
            className="font-bold text-red-800 underline underline-offset-4"
          >
            See the full menu
          </Link>
        </div>

        <Suspense
          fallback={
            <p className="rounded-2xl bg-orange-50 p-6 text-stone-600">
              Loading the menu...
            </p>
          }
        >
          <FeaturedMenu />
        </Suspense>
      </section>

      <section className="bg-[#fff4e5]">
        <div className="mx-auto max-w-7xl px-6 py-16">
          <p className="font-bold uppercase tracking-widest text-orange-700">
            Find your kind of pizza
          </p>

          <h2 className="mt-2 text-3xl font-black text-red-950 md:text-4xl">
            Browse by category
          </h2>

          <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-3">
            {categories.map((category) => (
              <Link
                key={category.name}
                href={`/menu?category=${encodeURIComponent(category.name)}`}
                className="rounded-2xl border border-orange-200 bg-white p-5 transition hover:-translate-y-1 hover:shadow-md md:p-6"
              >
                <span className="text-4xl" aria-hidden="true">
                  {category.icon}
                </span>

                <h3 className="mt-4 font-bold text-red-950">
                  {category.name}
                </h3>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <HowItWorks />

      <section className="mx-auto max-w-7xl px-6 py-16">
        <p className="font-bold uppercase tracking-widest text-orange-700">
          Made for pizza lovers
        </p>

        <h2 className="mt-2 text-3xl font-black text-red-950 md:text-4xl">
          Why choose PizzaHub?
        </h2>

        <div className="mt-7 grid gap-5 md:grid-cols-3">
          {[
            {
              title: "Local restaurants",
              description: "Explore pizza menus from kitchens in your area.",
              icon: "📍",
            },
            {
              title: "Easy to explore",
              description: "Search the menu and browse by category.",
              icon: "🔎",
            },
            {
              title: "Clear menu details",
              description: "Check the pizza, location, and price before you choose.",
              icon: "✨",
            },
          ].map((item) => (
            <article
              key={item.title}
              className="rounded-2xl border border-orange-200 bg-white p-6 shadow-sm"
            >
              <span className="text-3xl" aria-hidden="true">
                {item.icon}
              </span>

              <h3 className="mt-4 text-xl font-bold text-red-950">
                {item.title}
              </h3>

              <p className="mt-2 leading-7 text-stone-600">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}