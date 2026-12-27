
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

import { useCart } from "../../context/CartContext";
import { authClient } from "../../lib/auth-client";
import API_URL from "../../lib/api";

// Get the current date in Bangladesh timezone.
// This function is called only from event handlers.
function getTodayInBangladesh(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values: Record<string, string> = {};

  for (const part of parts) {
    if (part.type !== "literal") {
      values[part.type] = part.value;
    }
  }

  return `${values.year}-${values.month}-${values.day}`;
}

export default function CheckoutPage() {
  const {
    cart,
    totalItems,
    totalPrice,
    clearCart,
  } = useCart();

  const [deliveryDate, setDeliveryDate] = useState("");
  const [minimumDeliveryDate, setMinimumDeliveryDate] = useState("");

  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [notes, setNotes] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");

  // =====================================================
  // HANDLE ORDER SUBMISSION
  // =====================================================

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");

    if (loading) return;

    if (cart.length === 0) {
      setError("Your cart is empty. Please add pizzas first.");
      return;
    }

    // Calculate today's date inside the event handler.
    const today = getTodayInBangladesh();

    if (!deliveryDate) {
      setError("Please select a delivery date.");
      return;
    }

    if (deliveryDate < today) {
      setError("Delivery date cannot be in the past.");
      return;
    }

    if (deliveryAddress.trim().length < 5) {
      setError("Please enter a valid delivery address.");
      return;
    }

    if (
      !/^[+\d][\d\s()-]{6,19}$/.test(contactPhone.trim())
    ) {
      setError("Please enter a valid contact phone number.");
      return;
    }

    if (notes.trim().length > 500) {
      setError("Notes cannot exceed 500 characters.");
      return;
    }

    setLoading(true);

    try {
      // Check authenticated user.
      const sessionResult = await authClient.getSession();

      if (
        sessionResult.error ||
        !sessionResult.data?.user
      ) {
        setError("Please login before placing your order.");
        return;
      }

      const user = sessionResult.data.user as {
        role?: string;
      };

      if (user.role && user.role !== "customer") {
        setError("Only customer accounts can place orders.");
        return;
      }

      // Retrieve Better Auth JWT.
      const {
        data: tokenData,
        error: tokenError,
      } = await authClient.token();

      if (tokenError || !tokenData?.token) {
        setError(
          "Authentication token unavailable. Please login again."
        );
        return;
      }

      // Send order to backend.
      const response = await fetch(`${API_URL}/api/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tokenData.token}`,
        },
        credentials: "include",
        body: JSON.stringify({
          items: cart.map((item) => ({
            menuItemId: item._id,
            quantity: item.quantity,
          })),
          deliveryDate,
          deliveryAddress: deliveryAddress.trim(),
          contactPhone: contactPhone.trim(),
          notes: notes.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to place your order."
        );
      }

      // Clear cart only after successful order placement.
      setOrderNumber(
        result.order?.orderNumber ||
          "Order placed successfully"
      );

      clearCart();
    } catch (err) {
      console.error("Checkout error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // ORDER SUCCESS SCREEN
  // =====================================================

  if (orderNumber) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf7f2] px-5 py-12">
        <section className="w-full max-w-xl rounded-3xl border border-orange-100 bg-white p-8 text-center shadow-lg sm:p-12">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-4xl text-green-700">
            ✓
          </div>

          <h1 className="mt-6 text-3xl font-black text-red-950">
            Order Placed Successfully!
          </h1>

          <p className="mt-4 text-stone-600">
            Thank you for ordering from PizzaHub.
            Your order has been received.
          </p>

          <div className="mt-7 rounded-2xl bg-orange-50 p-5">
            <p className="text-sm font-semibold text-stone-600">
              Your Order Number
            </p>

            <p className="mt-2 break-all text-xl font-black text-red-800">
              {orderNumber}
            </p>

            <p className="mt-4 text-sm font-semibold text-stone-600">
              Delivery Date
            </p>

            <p className="mt-1 font-bold text-red-900">
              {deliveryDate}
            </p>
          </div>

          <p className="mt-5 text-sm text-stone-600">
            Payment Method: Cash on Delivery
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/dashboard/customer"
              className="flex-1 rounded-full bg-red-800 px-6 py-3 font-bold text-white transition hover:bg-red-900"
            >
              My Dashboard
            </Link>

            <Link
              href="/menu"
              className="flex-1 rounded-full border-2 border-red-800 px-6 py-3 font-bold text-red-800 transition hover:bg-red-50"
            >
              Continue Shopping
            </Link>
          </div>
        </section>
      </main>
    );
  }

  // =====================================================
  // EMPTY CART
  // =====================================================

  if (cart.length === 0) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf7f2] px-5 py-12">
        <section className="w-full max-w-lg rounded-3xl border border-orange-100 bg-white p-10 text-center shadow-sm">
          <h1 className="text-3xl font-black text-red-950">
            Your Cart is Empty
          </h1>

          <p className="mt-3 text-stone-600">
            Add some delicious pizzas before checkout.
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

  // =====================================================
  // CHECKOUT PAGE
  // =====================================================

  return (
    <main className="min-h-screen bg-[#faf7f2]">
      <section className="border-b border-orange-100 bg-[#fff4e5]">
        <div className="mx-auto max-w-7xl px-6 py-12">
          <p className="text-sm font-bold uppercase tracking-widest text-orange-800">
            Complete Your Order
          </p>

          <h1 className="mt-3 text-4xl font-black text-red-950">
            Checkout
          </h1>

          <p className="mt-3 text-stone-700">
            Enter your delivery information to place your order.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-8 px-6 py-10 lg:grid-cols-3">

        {/* DELIVERY INFORMATION */}
        <section className="lg:col-span-2">
          <div className="rounded-3xl border border-orange-100 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-2xl font-black text-red-950">
              Delivery Information
            </h2>

            <form
              onSubmit={handleSubmit}
              className="mt-7 space-y-6"
            >
              {/* Delivery Date */}
              <div>
                <label
                  htmlFor="deliveryDate"
                  className="mb-2 block text-sm font-bold text-stone-700"
                >
                  Delivery Date
                </label>

                <input
                  id="deliveryDate"
                  type="date"
                  value={deliveryDate}
                  min={minimumDeliveryDate || undefined}
                  onFocus={() => {
                    if (!minimumDeliveryDate) {
                      setMinimumDeliveryDate(
                        getTodayInBangladesh()
                      );
                    }
                  }}
                  onChange={(event) =>
                    setDeliveryDate(event.target.value)
                  }
                  required
                  disabled={loading}
                  className="w-full rounded-xl border border-orange-200 px-4 py-3 outline-none transition focus:border-red-700 disabled:bg-stone-100"
                />

                <p className="mt-2 text-xs text-stone-500">
                  Select today or a future delivery date.
                </p>
              </div>

              {/* Delivery Address */}
              <div>
                <label
                  htmlFor="deliveryAddress"
                  className="mb-2 block text-sm font-bold text-stone-700"
                >
                  Delivery Address
                </label>

                <textarea
                  id="deliveryAddress"
                  value={deliveryAddress}
                  onChange={(event) =>
                    setDeliveryAddress(event.target.value)
                  }
                  placeholder="Enter your full delivery address"
                  minLength={5}
                  maxLength={300}
                  required
                  rows={4}
                  disabled={loading}
                  className="w-full resize-none rounded-xl border border-orange-200 px-4 py-3 outline-none transition focus:border-red-700 disabled:bg-stone-100"
                />
              </div>

              {/* Contact Phone */}
              <div>
                <label
                  htmlFor="contactPhone"
                  className="mb-2 block text-sm font-bold text-stone-700"
                >
                  Contact Phone Number
                </label>

                <input
                  id="contactPhone"
                  type="tel"
                  value={contactPhone}
                  onChange={(event) =>
                    setContactPhone(event.target.value)
                  }
                  placeholder="01XXXXXXXXX"
                  maxLength={20}
                  required
                  disabled={loading}
                  className="w-full rounded-xl border border-orange-200 px-4 py-3 outline-none transition focus:border-red-700 disabled:bg-stone-100"
                />
              </div>

              {/* Additional Message */}
              <div>
                <label
                  htmlFor="notes"
                  className="mb-2 block text-sm font-bold text-stone-700"
                >
                  Additional Message (Optional)
                </label>

                <textarea
                  id="notes"
                  value={notes}
                  onChange={(event) =>
                    setNotes(event.target.value)
                  }
                  placeholder="Any special delivery instructions?"
                  maxLength={500}
                  rows={3}
                  disabled={loading}
                  className="w-full resize-none rounded-xl border border-orange-200 px-4 py-3 outline-none transition focus:border-red-700 disabled:bg-stone-100"
                />
              </div>

              {/* Payment Method */}
              <div className="rounded-2xl bg-orange-50 p-5">
                <p className="font-bold text-red-950">
                  Payment Method
                </p>

                <p className="mt-2 text-sm text-stone-600">
                  Cash on Delivery
                </p>
              </div>

              {/* Error Message */}
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >
                  {error}

                  {error.toLowerCase().includes("login") && (
                    <Link
                      href="/login"
                      className="ml-2 font-bold underline"
                    >
                      Login
                    </Link>
                  )}
                </div>
              )}

              {/* Submit Order */}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-red-800 px-6 py-4 font-bold text-white transition hover:bg-red-900 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading
                  ? "Placing Your Order..."
                  : "Place Order"}
              </button>
            </form>
          </div>
        </section>

        {/* ORDER SUMMARY */}
        <aside className="h-fit rounded-3xl border border-orange-100 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-black text-red-950">
            Order Summary
          </h2>

          <div className="mt-6 space-y-4">
            {cart.map((item) => (
              <div
                key={item._id}
                className="flex justify-between gap-4"
              >
                <div>
                  <p className="font-bold text-stone-800">
                    {item.itemName}
                  </p>

                  <p className="mt-1 text-sm text-stone-500">
                    ${item.price} × {item.quantity}
                  </p>
                </div>

                <p className="shrink-0 font-bold text-red-800">
                  ${(item.price * item.quantity).toFixed(2)}
                </p>
              </div>
            ))}
          </div>

          <div className="my-6 border-t border-orange-100" />

          <div className="flex justify-between text-stone-600">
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

          <div className="my-5 border-t border-orange-100" />

          <div className="flex justify-between text-lg font-black text-red-950">
            <span>Total</span>

            <span>${totalPrice.toFixed(2)}</span>
          </div>

          <p className="mt-5 text-xs text-stone-500">
            Delivery charges, if any, will be confirmed separately.
          </p>

          <Link
            href="/cart"
            className="mt-6 block text-center text-sm font-bold text-red-800 underline underline-offset-4"
          >
            Back to Cart
          </Link>
        </aside>
      </div>
    </main>
  );
}
