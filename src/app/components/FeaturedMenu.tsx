import Link from "next/link";

type Pizza = {
  _id: string;
  itemName: string;
  category: string;
  price: number;
  location: string;
};

export default async function FeaturedMenu() {
  try {
    const response = await fetch("http://localhost:5000/api/menu", {
      cache: "no-store",
    });

    if (!response.ok) {
      return <p>Could not load featured pizzas.</p>;
    }

    const pizzas: Pizza[] = await response.json();

    return (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {pizzas.slice(0, 6).map((pizza) => (
          <article
            key={pizza._id}
            className="rounded-2xl border border-orange-200 bg-white p-6"
          >
            <div className="mb-4 flex h-32 items-center justify-center rounded-xl bg-orange-100 text-6xl">
              🍕
            </div>
            <p className="text-sm font-semibold text-orange-700">
              {pizza.category}
            </p>
            <h3 className="mt-2 text-xl font-bold text-red-900">
              {pizza.itemName}
            </h3>
            <p className="mt-2 text-stone-600">{pizza.location}</p>
            <p className="mt-4 text-lg font-bold text-red-700">
              ${pizza.price}
            </p>
          </article>
        ))}

        {pizzas.length === 0 && <p>No pizzas available yet.</p>}

        <Link
          href="/menu"
          className="font-bold text-red-700 underline"
        >
          Browse all pizzas →
        </Link>
      </div>
    );
  } catch {
    return <p>Could not connect to the menu server.</p>;
  }
}