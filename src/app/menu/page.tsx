
import Link from "next/link";
import { Suspense } from "react";
import PizzaImage from "../components/PizzaImage";
import AddToCartButton from "../components/AddToCartButton";
import API_URL from "../../lib/api";

type Pizza = {
  _id: string;
  itemName: string;
  category: string;
  price: number;
  location: string;
};

type MenuApiResponse = {
  success?: boolean;
  menuItems?: Pizza[];
  total?: number;
};

type MenuProps = {
  searchParams: Promise<{
    search?: string;
    category?: string;
    location?: string;
    sort?: string;
  }>;
};

async function MenuList({ searchParams }: MenuProps) {
  const {
    search = "",
    category = "",
    location = "",
    sort = "",
  } = await searchParams;

  const params = new URLSearchParams();

  if (search) params.set("search", search);
  if (category) params.set("category", category);
  if (location) params.set("location", location);
  if (sort) params.set("sort", sort);

  let pizzas: Pizza[] = [];

  try {
    const response = await fetch(
      `${API_URL}/api/menu?${params.toString()}`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      console.error(
        "Menu API failed:",
        response.status,
        response.statusText
      );

      return (
        <p className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">
          Could not load the menu. Please try again later.
        </p>
      );
    }

    const data: unknown = await response.json();

    // Support both direct array and current backend response.
    if (Array.isArray(data)) {
      pizzas = data as Pizza[];
    } else if (
      data !== null &&
      typeof data === "object" &&
      "menuItems" in data &&
      Array.isArray((data as MenuApiResponse).menuItems)
    ) {
      pizzas = (data as MenuApiResponse).menuItems!;
    } else {
      console.error("Invalid menu API response:", data);

      return (
        <p className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">
          The menu data could not be processed. Please try again later.
        </p>
      );
    }
  } catch (error) {
    console.error("Menu loading error:", error);

    return (
      <p className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">
        Could not connect to the menu server.
      </p>
    );
  }

  return (
    <>
      <form className="mb-8 grid gap-3 rounded-3xl border border-orange-100 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <input
          name="search"
          defaultValue={search}
          placeholder="Search pizzas"
          aria-label="Search pizzas"
          className="rounded-xl border border-stone-200 px-4 py-3 outline-none focus:border-red-700"
        />

        <select
          name="category"
          defaultValue={category}
          aria-label="Filter by category"
          className="rounded-xl border border-stone-200 bg-white px-4 py-3"
        >
          <option value="">All categories</option>
          <option value="Classic Pizzas">Classic Pizzas</option>
          <option value="Vegetarian Pizzas">Vegetarian Pizzas</option>
          <option value="Meat Lovers">Meat Lovers</option>
          <option value="Specialty / Gourmet Pizzas">
            Specialty / Gourmet Pizzas
          </option>
          <option value="Sides & Appetizers">Sides & Appetizers</option>
          <option value="Beverages & Desserts">
            Beverages & Desserts
          </option>
        </select>

        <input
          name="location"
          defaultValue={location}
          placeholder="Location"
          aria-label="Filter by location"
          className="rounded-xl border border-stone-200 px-4 py-3 outline-none focus:border-red-700"
        />

        <select
          name="sort"
          defaultValue={sort}
          aria-label="Sort by price"
          className="rounded-xl border border-stone-200 bg-white px-4 py-3"
        >
          <option value="">Recommended</option>
          <option value="asc">Price: low to high</option>
          <option value="desc">Price: high to low</option>
        </select>

        <button className="rounded-xl bg-red-800 px-5 py-3 font-bold text-white transition hover:bg-red-900">
          Apply filters
        </button>
      </form>

      <p className="mb-5 text-sm text-stone-600">
        Showing {pizzas.length}{" "}
        {pizzas.length === 1 ? "item" : "items"}
      </p>

      {pizzas.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-orange-200 bg-white px-6 py-14 text-center">
          <h2 className="text-xl font-bold text-red-950">
            No pizzas found
          </h2>

          <p className="mt-2 text-stone-600">
            Try another search or clear your filters.
          </p>

          <Link
            href="/menu"
            className="mt-5 inline-block font-bold text-red-800 underline underline-offset-4"
          >
            Clear filters
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {pizzas.map((pizza) => (
            <article
              key={pizza._id}
              className="group overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="overflow-hidden">
                <PizzaImage name={pizza.itemName} />
              </div>

              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-orange-700">
                      {pizza.category}
                    </p>

                    <h2 className="mt-2 text-xl font-black text-red-950">
                      {pizza.itemName}
                    </h2>
                  </div>

                  <p className="shrink-0 rounded-full bg-[#fff0dc] px-3 py-1.5 font-bold text-red-800">
                    ${pizza.price}
                  </p>
                </div>

                <p className="mt-3 text-sm text-stone-600">
                  {pizza.location}
                </p>

                <Link
                  href={`/menu/${pizza._id}`}
                  className="mt-5 block rounded-full bg-red-800 px-5 py-3 text-center text-sm font-bold text-white transition hover:bg-red-900"
                >
                  View pizza
                </Link>

                <AddToCartButton pizza={pizza} />
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

export default function MenuPage(props: MenuProps) {
  return (
    <main className="min-h-screen bg-[#faf7f2]">
      <section className="border-b border-orange-100 bg-[#fff4e5]">
        <div className="mx-auto max-w-7xl px-6 py-12 md:py-16">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-orange-800">
            Fresh from local kitchens
          </p>

          <h1 className="mt-3 text-4xl font-black tracking-tight text-red-950 md:text-5xl">
            Explore the pizza menu
          </h1>

          <p className="mt-4 max-w-2xl leading-7 text-stone-700">
            Search by name, narrow the menu by category or location,
            and compare prices.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-6 py-10">
        <Suspense
          fallback={
            <p className="rounded-2xl bg-white p-6 text-stone-600">
              Loading the menu...
            </p>
          }
        >
          <MenuList {...props} />
        </Suspense>
      </div>
    </main>
  );
}
