
import Image from "next/image";

const pizzaImages: Record<string, string> = {
  // Existing Menu Items
  "Margherita Pizza": "/images/margherita.jpg",
  "Pepperoni Pizza": "/images/pepperoni.jpg",
  "Garden Veggie Pizza": "/images/veggie.jpg",
  "Smoky BBQ Chicken Pizza": "/images/bbq-chicken.jpg",
  "Four Cheese Pizza": "/images/four-cheese.jpg",
  "Garlic Cheese Bread": "/images/garlic-bread.jpg",

  // Chicken and Meat Pizzas
  "Tandoori Chicken Pizza": "/images/tandoori-chicken.jpg",
  "Peri Peri Chicken Pizza": "/images/peri-peri-chicken.jpg",
  "Hawaiian Pizza": "/images/hawaiian.jpg",
  "Spicy Beef Pizza": "/images/spicy-beef.jpg",
  "Chicken Alfredo Pizza": "/images/chicken-alfredo.jpg",

  // Vegetarian and Specialty Pizzas
  "BBQ Paneer Pizza": "/images/bbq-paneer.jpg",
  "Mexican Fiesta Pizza": "/images/mexican-fiesta.jpg",
  "Spinach & Corn Pizza": "/images/spinach-corn.jpg",
  "Mushroom Delight Pizza": "/images/mushroom-delight.jpg",
  "Cheese Burst Pizza": "/images/cheese-burst.jpg",
  "Pesto Veggie Pizza": "/images/pesto-veggie.jpg",

  // Side Items and Desserts
  "Chicken Wings": "/images/chicken-wings.jpg",
  "Loaded Nachos": "/images/loaded-nachos.jpg",
  "Chocolate Lava Cake": "/images/chocolate-lava-cake.jpg",
};

export default function PizzaImage({ name }: { name: string }) {
  const imagePath =
    pizzaImages[name] || "/images/margherita.jpg";

  return (
    <Image
      src={imagePath}
      alt={name}
      width={900}
      height={600}
      className="h-52 w-full rounded-xl object-cover md:h-64"
    />
  );
}
