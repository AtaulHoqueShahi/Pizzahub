import Image from "next/image";
import Link from "next/link";

type Pizza = {
  _id: string;
  itemName: string;
  category: string;
  price: number;
  location: string;
};

const pizzaImages: Record<string, string> = {
  "Margherita Pizza": "/images/margherita.jpg",
  "Pepperoni Pizza": "/images/pepperoni.jpg",
};

export default async function FeaturedMenu() {
  let pizzas: Pizza[];

  try {
    const response = await fetch("http://localhost:5000/api/menu", {
      cache: "no-store",
    });

    if (!response.ok) {
      return <p>Could not load featured pizzas.</p>;
    }

    pizzas = await response.json();
  } catch {
    return <p>Could not connect to the menu server.</p>;
  }

  if (pizzas.length === 0) {
    return <p>No pizzas available yet.</p>;
  }

  return (
    <div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {pizzas.slice(0, 6).map((pizza) => (
          <article
            key={pizza._id}
            className="flex flex-col overflow-hidden rounded-2xl border border-orange-200 bg-white shadow-sm"
          >
            {pizzaImages[pizza.itemName] ? (
              <Image
                src={pizzaImages[pizza.itemName]}
                alt={pizza.itemName}
                width={600}
                height={400}
                className="h-52 w-full object-cover"
              />
            ) : (
              <div className="flex h-52 items-center justify-center bg-orange-100 text-6xl">
                🍕
              </div>
            )}

            <div className="flex flex-1 flex-col p-6">
              <p className="text-sm font-semibold text-orange-700">
                {pizza.category}
              </p>

              <h3 className="mt-2 text-xl font-bold text-red-900">
                {pizza.itemName}
              </h3>

              <p className="mt-2 text-stone-600">
                {pizza.location}
              </p>

              <p className="mt-4 text-lg font-bold text-red-700">
                ${pizza.price}
              </p>

              <Link
                href={`/menu/${pizza._id}`}
                className="mt-5 rounded-full bg-red-700 px-5 py-3 text-center font-bold text-white hover:bg-red-800"
              >
                View Details
              </Link>
            </div>
          </article>
        ))}
      </div>

      <Link
        href="/menu"
        className="mt-6 inline-block font-bold text-red-700 underline"
      >
        Browse all pizzas →
      </Link>
    </div>
  );
}