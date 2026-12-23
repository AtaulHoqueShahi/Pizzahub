import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";

type Pizza = {
  _id: string;
  itemName: string;
  category: string;
  price: number;
  location: string;
  description?: string;
};

type PageProps = {
  params: Promise<{ id: string }>;
};

async function PizzaDetails({ params }: PageProps) {
  const { id } = await params;

  let response: Response;

  try {
    response = await fetch(
      `http://localhost:5000/api/menu/${encodeURIComponent(id)}`,
      { cache: "no-store" }
    );
  } catch {
    return <p>Could not connect to the menu server.</p>;
  }

  if (response.status === 404 || response.status === 400) {
    notFound();
  }

  if (!response.ok) {
    return <p>Could not load pizza details.</p>;
  }

  const pizza: Pizza = await response.json();

  return (
    <article className="grid gap-8 rounded-3xl bg-white p-6 shadow-sm md:grid-cols-2 md:p-10">
      <div
        aria-hidden="true"
        className="flex min-h-64 items-center justify-center rounded-2xl bg-orange-100 text-[120px] md:min-h-96"
      >
        🍕
      </div>

      <div className="flex flex-col justify-center">
        <p className="font-semibold text-orange-700">
          {pizza.category}
        </p>

        <h1 className="mt-3 text-4xl font-black text-red-900">
          {pizza.itemName}
        </h1>

        <p className="mt-4 text-stone-600">
          Location: {pizza.location}
        </p>

        {pizza.description && (
          <p className="mt-4 leading-7 text-stone-700">
            {pizza.description}
          </p>
        )}

        <p className="mt-6 text-3xl font-bold text-red-700">
          ${pizza.price}
        </p>

        <Link
          href="/menu"
          className="mt-8 w-fit rounded-full bg-red-700 px-6 py-3 font-bold text-white hover:bg-red-800"
        >
          Back to Menu
        </Link>
      </div>
    </article>
  );
}

export default function DetailsPage(props: PageProps) {
  return (
    <main className="mx-auto min-h-screen max-w-6xl px-6 py-12">
      <Suspense fallback={<p>Loading pizza details...</p>}>
        <PizzaDetails {...props} />
      </Suspense>
    </main>
  );
}