
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import API_URL from "../../lib/api";

type Pizza = {
  _id: string;
  itemName: string;
  category: string;
  price: number;
  location: string;
};

type MenuApiResponse = {
  success?: boolean;
  menuItems?: Pizza[];
  total?: number;
};

const pizzaImages: Record<string, string> = {
  "Margherita Pizza": "/images/margherita.jpg",
  "Pepperoni Pizza": "/images/pepperoni.jpg",
  "Garden Veggie Pizza": "/images/veggie.jpg",
  "Smoky BBQ Chicken Pizza": "/images/bbq-chicken.jpg",
  "Four Cheese Pizza": "/images/four-cheese.jpg",
  "Garlic Cheese Bread": "/images/garlic-bread.jpg",
};

export default async function FeaturedMenu() {
  // Wait for the actual request before fetching fresh menu data.
  await connection();

  let pizzas: Pizza[] = [];

  try {
    const response = await fetch(`${API_URL}/api/menu`, {
      cache: "no-store",
    });

    if (!response.ok) {
      console.error(
        "Featured menu API failed:",
        response.status,
        response.statusText
      );

      return <p>Could not load featured pizzas.</p>;
    }

    const data: unknown = await response.json();

    if (Array.isArray(data)) {
      pizzas = data as Pizza[];
    } else if (
      data !== null &&
      typeof data === "object" &&
      "menuItems" in data &&
      Array.isArray((data as MenuApiResponse).menuItems)
    ) {
      pizzas = (data as MenuApiResponse).menuItems!;
    } else {
      console.error("Invalid menu API response:", data);

      return <p>Could not load featured pizzas.</p>;
    }
  } catch (error) {
    console.error("Featured menu loading error:", error);

    return <p>Could not connect to the menu server.</p>;
  }

  if (pizzas.length === 0) {
    return <p>No pizzas available yet.</p>;
  }

  return (
    <div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {pizzas.slice(0, 6).map((pizza) => {
          const imagePath =
            pizzaImages[pizza.itemName] || "/images/margherita.jpg";

          return (
            <article
              key={pizza._id}
              className="flex flex-col overflow-hidden rounded-2xl border border-orange-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
            >
              <Image
                src={imagePath}
                alt={pizza.itemName}
                width={600}
                height={400}
                className="h-52 w-full object-cover"
              />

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
                  className="mt-5 rounded-full bg-red-700 px-5 py-3 text-center font-bold text-white transition hover:bg-red-800"
                >
                  View Details
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
