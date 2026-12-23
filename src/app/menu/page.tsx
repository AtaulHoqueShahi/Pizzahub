import { Suspense } from "react";

type Pizza = {
  _id: string;
  itemName: string;
  category: string;
  price: number;
  location: string;
};

type MenuProps = {
  searchParams: Promise<{ search?: string }>;
};

async function MenuList({ searchParams }: MenuProps) {
  const { search = "" } = await searchParams;

  const response = await fetch("http://localhost:5000/api/menu", {
    cache: "no-store",
  });

  if (!response.ok) {
    return <p>Could not load menu.</p>;
  }

  const pizzas: Pizza[] = await response.json();

  const filtered = pizzas.filter((pizza) =>
    pizza.itemName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {filtered.length === 0 && <p>No pizzas found.</p>}

      {filtered.map((pizza) => (
        <article
          key={pizza._id}
          className="rounded-xl border border-orange-200 bg-white p-6"
        >
          <p className="text-sm text-orange-700">{pizza.category}</p>
          <h2 className="mt-2 text-xl font-bold">{pizza.itemName}</h2>
          <p className="mt-2 text-stone-600">{pizza.location}</p>
          <p className="mt-4 font-semibold text-red-700">
            ${pizza.price}
          </p>
        </article>
      ))}
    </div>
  );
}

export default function MenuPage(props: MenuProps) {
  return (
    <main className="min-h-screen bg-orange-50 p-8">
      <h1 className="mb-6 text-4xl font-bold text-red-800">
        Browse Menu
      </h1>

      <form className="mb-8 flex gap-3">
        <input
          name="search"
          placeholder="Search pizza..."
          className="rounded-lg border bg-white px-4 py-2"
        />
        <button className="rounded-lg bg-red-700 px-5 py-2 text-white">
          Search
        </button>
      </form>

      <Suspense fallback={<p>Loading menu...</p>}>
        <MenuList {...props} />
      </Suspense>
    </main>
  );
}