
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import PizzaImage from "../../components/PizzaImage";
import API_URL from "../../../lib/api";

type Pizza = {
  _id: string;
  itemName: string;
  category: string;
  price: number;
  location: string;
  description?: string;
  ingredients?: string[];
};

type PageProps = {
  params: Promise<{ id: string }>;
};

async function PizzaDetails({ params }: PageProps) {
  const { id } = await params;
  let response: Response;

  try {
    response = await fetch(
      `${API_URL}/api/menu/${encodeURIComponent(id)}`,
      { cache: "no-store" }
    );
  } catch {
    return <p>Could not connect to the menu server.</p>;
  }

  if (response.status === 400 || response.status === 404) {
    notFound();
  }

  if (!response.ok) {
    return <p>Could not load pizza details.</p>;
  }

  const pizza: Pizza = await response.json();

  return (
    <article className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="overflow-hidden rounded-3xl bg-white p-3 shadow-sm">
        <PizzaImage name={pizza.itemName} />
      </div>

      <section className="rounded-3xl border border-orange-100 bg-white p-6 shadow-sm md:p-9">
        <Link
          href="/menu"
          className="text-sm font-bold text-red-800 underline"
        >
          ← Back to menu
        </Link>

        <p className="mt-8 text-sm font-bold uppercase tracking-widest text-orange-700">
          {pizza.category}
        </p>

        <h1 className="mt-3 text-4xl font-black text-red-950">
          {pizza.itemName}
        </h1>

        {pizza.description && (
          <p className="mt-5 leading-7 text-stone-600">
            {pizza.description}
          </p>
        )}

        <div className="mt-6 flex items-center justify-between border-y border-orange-100 py-5">
          <div>
            <p className="text-sm text-stone-500">Location</p>
            <p className="font-semibold">{pizza.location}</p>
          </div>

          <p className="text-3xl font-black text-red-800">
            ${pizza.price}
          </p>
        </div>

        {!!pizza.ingredients?.length && (
          <div className="mt-6">
            <h2 className="text-xl font-bold text-red-950">
              Ingredients
            </h2>

            <ul className="mt-3 flex flex-wrap gap-2">
              {pizza.ingredients.map((ingredient) => (
                <li
                  key={ingredient}
                  className="rounded-full bg-orange-100 px-4 py-2 text-sm font-medium text-red-900"
                >
                  {ingredient}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </article>
  );
}

export default function DetailsPage(props: PageProps) {
  return (
    <main className="mx-auto min-h-screen max-w-7xl px-6 py-12">
      <Suspense fallback={<p>Loading pizza details...</p>}>
        <PizzaDetails {...props} />
      </Suspense>
    </main>
  );
}
