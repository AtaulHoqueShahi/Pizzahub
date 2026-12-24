import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import PizzaImage from "../../components/PizzaImage";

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
    return (
      <p className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">
        Menu server-এর সঙ্গে যোগাযোগ করা যায়নি।
      </p>
    );
  }

  if (response.status === 400 || response.status === 404) {
    notFound();
  }

  if (!response.ok) {
    return (
      <p className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">
        Pizza details লোড করা যায়নি।
      </p>
    );
  }

  const pizza: Pizza = await response.json();

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="overflow-hidden rounded-3xl border border-orange-100 bg-white p-3 shadow-sm">
        <PizzaImage name={pizza.itemName} />
      </div>

      <section className="flex flex-col justify-center rounded-3xl border border-orange-100 bg-white p-6 shadow-sm md:p-9">
        <Link
          href="/menu"
          className="w-fit text-sm font-bold text-red-800 underline underline-offset-4"
        >
          ← Back to menu
        </Link>

        <p className="mt-8 text-sm font-bold uppercase tracking-widest text-orange-700">
          {pizza.category}
        </p>

        <h1 className="mt-3 text-4xl font-black tracking-tight text-red-950 md:text-5xl">
          {pizza.itemName}
        </h1>

        <p className="mt-5 leading-7 text-stone-600">
          {pizza.description ||
            "Freshly prepared by a local restaurant. Check the menu for more options."}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-y border-orange-100 py-5">
          <div>
            <p className="text-sm text-stone-500">Restaurant location</p>
            <p className="mt-1 font-semibold text-stone-800">
              {pizza.location}
            </p>
          </div>

          <p className="text-3xl font-black text-red-800">
            ${pizza.price}
          </p>
        </div>

        <div className="mt-6 rounded-2xl bg-[#fff4e5] p-5">
          <p className="font-bold text-red-950">Ordering information</p>
          <p className="mt-2 text-sm leading-6 text-stone-700">
            Online ordering is not available yet. Browse the menu to
            explore more items.
          </p>
        </div>

        <Link
          href="/menu"
          className="mt-6 inline-flex justify-center rounded-full bg-red-800 px-6 py-3 font-bold text-white transition hover:bg-red-900"
        >
          Continue browsing
        </Link>
      </section>
    </div>
  );
}

export default function DetailsPage(props: PageProps) {
  return (
    <main className="min-h-screen bg-[#faf7f2]">
      <div className="mx-auto max-w-7xl px-6 py-10 md:py-14">
        <Suspense
          fallback={
            <p className="rounded-2xl bg-white p-6 text-stone-600">
              Loading pizza details...
            </p>
          }
        >
          <PizzaDetails {...props} />
        </Suspense>
      </div>
    </main>
  );
}