import Link from "next/link";
import { Suspense } from "react";
import PizzaImage from "../components/PizzaImage";

type Pizza = {
  _id: string;
  itemName: string;
  category: string;
  price: number;
  location: string;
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

  let pizzas: Pizza[];

  try {
    const response = await fetch("http://localhost:5000/api/menu", {
      cache: "no-store",
    });

    if (!response.ok) {
      return <p>Could not load menu.</p>;
    }

    pizzas = await response.json();
  } catch {
    return <p>Could not connect to the menu server.</p>;
  }

  const categories = [...new Set(pizzas.map((p) => p.category))];
  const locations = [...new Set(pizzas.map((p) => p.location))];

  const filtered = pizzas.filter((pizza) => {
    const matchesSearch = pizza.itemName
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    return (
      matchesSearch &&
      (!category || pizza.category === category) &&
      (!location || pizza.location === location)
    );
  });

  if (sort === "asc") {
    filtered.sort((a, b) => a.price - b.price);
  } else if (sort === "desc") {
    filtered.sort((a, b) => b.price - a.price);
  }

  return (
    <>
      <form className="mb-8 flex flex-wrap gap-3 rounded-2xl bg-white p-5">
        <input
          name="search"
          defaultValue={search}
          placeholder="Search pizza..."
          aria-label="Search pizza"
          className="rounded-lg border px-4 py-2"
        />

        <select
          name="category"
          defaultValue={category}
          aria-label="Category"
          className="rounded-lg border px-4 py-2"
        >
          <option value="">All Categories</option>
          {categories.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <select
          name="location"
          defaultValue={location}
          aria-label="Location"
          className="rounded-lg border px-4 py-2"
        >
          <option value="">All Locations</option>
          {locations.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <select
          name="sort"
          defaultValue={sort}
          aria-label="Sort by price"
          className="rounded-lg border px-4 py-2"
        >
          <option value="">Default Sort</option>
          <option value="asc">Price: Low to High</option>
          <option value="desc">Price: High to Low</option>
        </select>

        <button className="rounded-lg bg-red-700 px-5 py-2 font-bold text-white">
          Apply Filters
        </button>

        <Link href="/menu" className="rounded-lg border px-5 py-2">
          Clear
        </Link>
      </form>

      <p className="mb-5 text-stone-600">
        {filtered.length} pizzas found
      </p>

      {filtered.length === 0 && <p>No pizzas found.</p>}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((pizza) => (
          <article
            key={pizza._id}
            className="flex flex-col rounded-2xl border border-orange-200 bg-white p-5 shadow-sm"
          >
            <PizzaImage name={pizza.itemName} />

            <p className="mt-4 text-sm text-orange-700">
              {pizza.category}
            </p>

            <h2 className="mt-2 text-xl font-bold text-red-900">
              {pizza.itemName}
            </h2>

            <p className="mt-2 text-stone-600">{pizza.location}</p>

            <p className="mt-4 font-bold text-red-700">
              ${pizza.price}
            </p>

            <Link
              href={`/menu/${pizza._id}`}
              className="mt-5 rounded-full bg-red-700 px-5 py-3 text-center font-bold text-white"
            >
              View Details
            </Link>
          </article>
        ))}
      </div>
    </>
  );
}

export default function MenuPage(props: MenuProps) {
  return (
    <main className="min-h-screen bg-orange-50 px-6 py-12">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-6 text-4xl font-bold text-red-800">
          Browse Menu
        </h1>

        <Suspense fallback={<p>Loading menu...</p>}>
          <MenuList {...props} />
        </Suspense>
      </div>
    </main>
  );
}