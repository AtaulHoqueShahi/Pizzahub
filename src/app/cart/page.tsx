
"use client";

import Link from "next/link";
import { useCart } from "../../context/CartContext";

export default function CartPage() {
  const {
    cart,
    totalItems,
    totalPrice,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  if (cart.length === 0) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf7f2] px-5 py-12">
        <section className="w-full max-w-lg rounded-3xl border border-orange-100 bg-white p-10 text-center shadow-sm">
          <h1 className="text-3xl font-black text-red-950">
            Your Cart is Empty
          </h1>

          <p className="mt-3 text-stone-600">
            You haven t added any pizzas yet.
          </p>

          <Link
            href="/menu"
            className="mt-7 inline-block rounded-full bg-red-800 px-7 py-3 font-bold text-white transition hover:bg-red-900"
          >
            Browse Menu
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#faf7f2]">
      <section className="border-b border-orange-100 bg-[#fff4e5]">
        <div className="mx-auto max-w-7xl px-6 py-12">
          <p className="text-sm font-bold uppercase tracking-widest text-orange-800">
            Your Selection
          </p>

          <h1 className="mt-3 text-4xl font-black text-red-950">
            Shopping Cart
          </h1>

          <p className="mt-3 text-stone-700">
            Review your pizzas before checkout.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-8 px-6 py-10 lg:grid-cols-3">
        <section className="space-y-5 lg:col-span-2">
          {cart.map((item) => (
            <article
              key={item._id}
              className="flex flex-col gap-5 rounded-3xl border border-orange-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex-1">
                <h2 className="text-xl font-black text-red-950">
                  {item.itemName}
                </h2>

                <p className="mt-2 text-sm text-stone-600">
                  Price: ${item.price}
                </p>

                <p className="mt-1 font-bold text-red-800">
                  Subtotal: ${(item.price * item.quantity).toFixed(2)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center overflow-hidden rounded-full border border-orange-200">
                  <button
                    type="button"
                    onClick={() =>
                      updateQuantity(item._id, item.quantity - 1)
                    }
                    disabled={item.quantity <= 1}
                    className="px-4 py-2 font-bold text-red-800 transition hover:bg-orange-50 disabled:opacity-40"
                    aria-label={`Decrease ${item.itemName} quantity`}
                  >
                    −
                  </button>

                  <span className="min-w-10 text-center font-bold text-stone-800">
                    {item.quantity}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      updateQuantity(item._id, item.quantity + 1)
                    }
                    disabled={item.quantity >= 20}
                    className="px-4 py-2 font-bold text-red-800 transition hover:bg-orange-50 disabled:opacity-40"
                    aria-label={`Increase ${item.itemName} quantity`}
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(item._id)}
                  className="rounded-full border border-red-200 px-4 py-2 text-sm font-bold text-red-700 transition hover:bg-red-50"
                >
                  Remove
                </button>
              </div>
            </article>
          ))}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={clearCart}
              className="text-sm font-bold text-red-700 underline underline-offset-4 hover:text-red-900"
            >
              Clear Cart
            </button>
          </div>
        </section>

        <aside className="h-fit rounded-3xl border border-orange-100 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-black text-red-950">
            Order Summary
          </h2>

          <div className="mt-6 flex justify-between text-stone-600">
            <span>Total Items</span>
            <span className="font-bold text-stone-900">
              {totalItems}
            </span>
          </div>

          <div className="mt-4 flex justify-between text-stone-600">
            <span>Subtotal</span>
            <span className="font-bold text-stone-900">
              ${totalPrice.toFixed(2)}
            </span>
          </div>

          <div className="my-6 border-t border-orange-100" />

          <div className="flex justify-between text-lg font-black text-red-950">
            <span>Total</span>
            <span>${totalPrice.toFixed(2)}</span>
          </div>

          <p className="mt-4 text-xs text-stone-500">
            Delivery charges, if any, will be confirmed separately.
          </p>

          <Link
            href="/checkout"
            className="mt-7 block w-full rounded-full bg-red-800 px-5 py-3 text-center font-bold text-white transition hover:bg-red-900"
          >
            Proceed to Checkout
          </Link>

          <Link
            href="/menu"
            className="mt-4 block text-center text-sm font-bold text-red-800 underline underline-offset-4"
          >
            Continue Shopping
          </Link>
        </aside>
      </div>
    </main>
  );
}
