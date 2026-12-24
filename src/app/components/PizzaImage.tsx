const images: Record<string, string> = {
  "Margherita Pizza": "/images/margherita.jpg",
  "Pepperoni Pizza": "/images/pepperoni.jpg",
  "Garden Veggie Pizza": "/images/veggie.jpg",
  "Smoky BBQ Chicken Pizza": "/images/bbq-chicken.jpg",
  "Four Cheese Pizza": "/images/four-cheese.jpg",
  "Garlic Cheese Bread": "/images/garlic-bread.jpg",
};

export default function PizzaImage({ name }: { name: string }) {
  const imagePath = images[name] || "/images/margherita.jpg";

  return (
    <div
      role="img"
      aria-label={name}
      className="h-52 w-full rounded-xl bg-cover bg-center md:h-64"
      style={{
        backgroundImage: `url("${imagePath}")`,
      }}
    />
  );
}