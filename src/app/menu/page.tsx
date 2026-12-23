import Link from "next/link";
import { Suspense } from "react";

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
  }>;
};

async function MenuList({ searchParams }: MenuProps) {
  const { search = "", category = "" } = await searchParams;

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

  const filtered = pizzas.filter((pizza) => {
    const matchesSearch = pizza.itemName
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const matchesCategory = !category || pizza.category === category;

    return matchesSearch && matchesCategory;
  });

  return (
    <>
      <form className="mb-8 flex flex-wrap gap-3">
        <input
          name="search"
          defaultValue={search}
          placeholder="Search pizza..."
          aria-label="Search pizza"
          className="rounded-lg border bg-white px-4 py-2"
        />

        {category && (
          <input type="hidden" name="category" value={category} />
        )}

        <button className="rounded-lg bg-red-700 px-5 py-2 text-white">
          Search
        </button>

        {category && (
          <Link
            href="/menu"
            className="rounded-lg border border-red-700 px-5 py-2 text-red-700"
          >
            Clear Category
          </Link>
        )}
      </form>

      {category && (
        <p className="mb-4 font-semibold text-red-800">
          Category: {category}
        </p>
      )}

      {filtered.length === 0 && <p>No pizzas found.</p>}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((pizza) => (
          <article
            key={pizza._id}
            className="flex flex-col rounded-xl border border-orange-200 bg-white p-6"
          >
            <div
              aria-hidden="true"
              className="mb-4 flex h-40 items-center justify-center rounded-xl bg-orange-100 text-6xl"
            >
              🍕
            </div>

            <p className="text-sm text-orange-700">
              {pizza.category}
            </p>

            <h2 className="mt-2 text-xl font-bold">
              {pizza.itemName}
            </h2>

            <p className="mt-2 text-stone-600">
              {pizza.location}
            </p>

            <p className="mt-4 font-semibold text-red-700">
              ${pizza.price}
            </p>

            <Link
              href={`/menu/${pizza._id}`}
              className="mt-5 rounded-full bg-red-700 px-5 py-3 text-center font-bold text-white hover:bg-red-800"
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