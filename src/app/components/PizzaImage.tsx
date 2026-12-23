import Image from "next/image";

const images: Record<string, string> = {
  "Margherita Pizza": "/images/margherita.jpg",
  "Pepperoni Pizza": "/images/pepperoni.jpg",
};

export default function PizzaImage({ name }: { name: string }) {
  const src = images[name];

  if (!src) {
    return (
      <div className="flex h-52 items-center justify-center bg-orange-100 text-6xl">
        🍕
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={name}
      width={800}
      height={500}
      className="h-52 w-full rounded-xl object-cover md:h-64"
    />
  );
}