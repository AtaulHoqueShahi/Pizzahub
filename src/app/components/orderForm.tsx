"use client";

import { useState, type FormEvent } from "react";

type OrderPreview = {
  date: string;
  address: string;
  message: string;
};

export default function OrderForm() {
  const [preview, setPreview] = useState<OrderPreview | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const data = new FormData(event.currentTarget);

    setPreview({
      date: String(data.get("deliveryDate") || ""),
      address: String(data.get("deliveryAddress") || ""),
      message: String(data.get("message") || ""),
    });
  }

  return (
    <section className="mt-8 rounded-2xl border border-orange-200 bg-white p-6">
      <h2 className="mb-5 text-2xl font-bold text-red-900">
        Order Pizza
      </h2>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="date" className="mb-2 block font-semibold">
            Delivery Date
          </label>
          <input
            id="date"
            name="deliveryDate"
            type="date"
            required
            className="w-full rounded-lg border p-3"
          />
        </div>

        <div>
          <label htmlFor="address" className="mb-2 block font-semibold">
            Delivery Address
          </label>
          <textarea
            id="address"
            name="deliveryAddress"
            required
            rows={3}
            className="w-full rounded-lg border p-3"
          />
        </div>

        <div>
          <label htmlFor="message" className="mb-2 block font-semibold">
            Special Instructions
          </label>
          <textarea
            id="message"
            name="message"
            rows={3}
            className="w-full rounded-lg border p-3"
          />
        </div>

        <button
          type="submit"
          className="rounded-full bg-red-700 px-6 py-3 font-bold text-white"
        >
          Preview Order
        </button>
      </form>

      {preview && (
        <div className="mt-8 rounded-xl bg-orange-50 p-5">
          <h3 className="mb-4 text-xl font-bold text-red-900">
            Order Preview
          </h3>

          <p>Delivery Date — {preview.date}</p>
          <p className="mt-2">Address — {preview.address}</p>
          <p className="mt-2">
            Instructions — {preview.message || "None"}
          </p>

          <h4 className="mb-3 mt-6 font-bold">Status Timeline</h4>

          <ol className="space-y-3 border-l-2 border-orange-300 pl-5">
            <li className="font-semibold text-green-700">
              ● Preview ready
            </li>
            <li className="text-stone-500">
              ○ Pending
            </li>
            <li className="text-stone-500">
              ○ Accepted or Rejected
            </li>
          </ol>

          <p className="mt-5 text-sm text-stone-600">
            Demo preview only. No order has been placed.
          </p>
        </div>
      )}
    </section>
  );
}