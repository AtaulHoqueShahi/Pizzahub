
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

type MenuItemApiResponse = {
  success?: boolean;
  menuItem?: unknown;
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
  } catch (error) {
    console.error("Pizza details connection failed:", error);
    return <p>Could not connect to the menu server.</p>;
  }

  if (response.status === 400 || response.status === 404) {
    notFound();
  }

  if (!response.ok) {
    console.error("Pizza details API failed:", response.status);
    return <p>Could not load pizza details.</p>;
  }

  let data: MenuItemApiResponse;

  try {
    data = await response.json();
  } catch (error) {
    console.error("Invalid pizza details JSON:", error);
    return <p>Could not process pizza details.</p>;
  }

  if (
    !data ||
    typeof data !== "object" ||
    !data.menuItem ||
    typeof data.menuItem !== "object" ||
    Array.isArray(data.menuItem)
  ) {
    console.error("Invalid pizza details response:", data);
    return <p>Pizza details are currently unavailable.</p>;
  }

  const rawPizza = data.menuItem as Record<string, unknown>;

  if (
    typeof rawPizza._id !== "string" ||
    typeof rawPizza.itemName !== "string" ||
    typeof rawPizza.category !== "string" ||
    typeof rawPizza.price !== "number" ||
    typeof rawPizza.location !== "string"
  ) {
    console.error("Invalid pizza item data:", rawPizza);
    return <p>Pizza details could not be displayed.</p>;
  }

  const pizza: Pizza = {
    _id: rawPizza._id,
    itemName: rawPizza.itemName,
    category: rawPizza.category,
    price: rawPizza.price,
    location: rawPizza.location,
    description:
      typeof rawPizza.description === "string"
        ? rawPizza.description
        : undefined,
    ingredients: Array.isArray(rawPizza.ingredients)
      ? rawPizza.ingredients.filter(
          (ingredient): ingredient is string =>
            typeof ingredient === "string"
        )
      : [],
  };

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
              {pizza.ingredients.map((ingredient, index) => (
                <li
                  key={`${ingredient}-${index}`}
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
