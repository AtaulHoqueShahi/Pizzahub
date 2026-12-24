import Image from "next/image";

const pizzaImages: Record<string, string> = {
  "Margherita Pizza": "/images/margherita.jpg",
  "Pepperoni Pizza": "/images/pepperoni.jpg",
  "Garden Veggie Pizza": "/images/veggie.jpg",
  "Smoky BBQ Chicken Pizza": "/images/bbq-chicken.jpg",
  "Four Cheese Pizza": "/images/four-cheese.jpg",
  "Garlic Cheese Bread": "/images/garlic-bread.jpg",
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