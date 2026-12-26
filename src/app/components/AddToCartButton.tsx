"use client";

import { useCart } from "../../context/CartContext";

type AddToCartButtonProps = {
  pizza: {
    _id: string;
    itemName: string;
    price: number;
    category: string;
    location: string;
  };
};

export default function AddToCartButton({
  pizza,
}: AddToCartButtonProps) {
  const { addToCart } = useCart();

  return (
    <button
      type="button"
      onClick={() => addToCart(pizza)}
      className="mt-3 w-full rounded-full border-2 border-red-800 px-5 py-3 text-sm font-bold text-red-800 transition hover:bg-red-800 hover:text-white"
    >
      + Add to Cart
    </button>
  );
}