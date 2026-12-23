import { Suspense } from "react";

type Pizza = {
  _id: string;
  itemName: string;
  category: string;
  price: number;
  location: string;
};

async function PizzaMenu() {
  const response = await fetch("http://localhost:5000/api/menu", {
    cache: "no-store",
  });

  if (!response.ok) {
    return <p>Menu loading failed.</p>;
  }

  const pizzas: Pizza[] = await response.json();

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {pizzas.map((pizza) => (
        <article
          key={pizza._id}
          className="rounded-xl border border-orange-200 bg-white p-6"
        >
          <p className="text-sm text-orange-700">{pizza.category}</p>
          <h2 className="mt-2 text-xl font-bold text-stone-900">
            {pizza.itemName}
          </h2>
          <p className="mt-2 text-stone-600">{pizza.location}</p>
          <p className="mt-4 font-semibold text-red-700">
            ${pizza.price}
          </p>
        </article>
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-orange-50 p-8">
      <h1 className="mb-6 text-4xl font-bold text-red-800">
        PizzaHub Menu
      </h1>
      <Suspense fallback={<p>Loading pizzas...</p>}>
        <PizzaMenu />
      </Suspense>
    </main>
  );
}