
"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import API_URL from "../../../../../lib/api";
import { authClient } from "../../../../../lib/auth-client";

type OrderItem = {
  menuItemId?: string;
  itemName: string;
  category?: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

type Order = {
  _id: string;
  orderNumber: string;
  items: OrderItem[];
  subtotal: number;
  total: number;
  status: string;
  paymentStatus?: string;
  paymentMethod?: string;
  deliveryDate?: string;
  deliveryAddress?: string;
  contactPhone?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
};

type OrderResponse = {
  success: boolean;
  message?: string;
  order?: Order;
};

function formatCurrency(amount: number) {
  return `$${Number(amount || 0).toFixed(2)}`;
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

// Format YYYY-MM-DD without timezone shifting.
function formatDeliveryDate(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return "Not specified";
  }

  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-BD", {
    dateStyle: "medium",
  }).format(date);
}

function formatStatus(status: string) {
  return status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function getStatusClass(status: string) {
  switch (status.toLowerCase()) {
    case "delivered":
      return "bg-emerald-100 text-emerald-800";

    case "cancelled":
      return "bg-red-100 text-red-800";

    case "out_for_delivery":
      return "bg-blue-100 text-blue-800";

    case "ready_for_pickup":
      return "bg-indigo-100 text-indigo-800";

    case "preparing":
      return "bg-amber-100 text-amber-800";

    case "confirmed":
      return "bg-orange-100 text-orange-800";

    default:
      return "bg-stone-100 text-stone-700";
  }
}

function OrderDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const orderId = params.id;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // =====================================================
  // LOAD ORDER DETAILS
  // =====================================================

  const loadOrder = useCallback(async () => {
    try {
      const sessionResult = await authClient.getSession();

      if (
        sessionResult.error ||
        !sessionResult.data?.user
      ) {
        router.replace("/login");
        return;
      }

      const tokenResponse = await fetch("/api/auth/token", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const tokenData = await tokenResponse.json();

      if (!tokenResponse.ok || !tokenData.token) {
        throw new Error(
          "Unable to retrieve authentication token."
        );
      }

      const response = await fetch(
        `${API_URL}/api/orders/${encodeURIComponent(orderId)}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${tokenData.token}`,
          },
          cache: "no-store",
        }
      );

      const result: OrderResponse = await response.json();

      if (!response.ok || !result.success || !result.order) {
        throw new Error(
          result.message || "Failed to load order details."
        );
      }

      setOrder(result.order);
      setError("");
    } catch (err) {
      console.error("Order details error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading order details."
      );
    } finally {
      setLoading(false);
    }
  }, [orderId, router]);

  // =====================================================
  // INITIAL LOAD
  // =====================================================

  useEffect(() => {
    let active = true;

    const task = Promise.resolve().then(() => {
      if (active) {
        return loadOrder();
      }
    });

    return () => {
      active = false;
      void task;
    };
  }, [loadOrder]);

  // =====================================================
  // RETRY
  // =====================================================

  const handleRetry = () => {
    setLoading(true);
    setError("");
    void loadOrder();
  };

  // =====================================================
  // LOADING SCREEN
  // =====================================================

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf7f2] px-5">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-orange-200 border-t-red-800" />

          <p className="mt-4 font-semibold text-stone-600">
            Loading order details...
          </p>
        </div>
      </main>
    );
  }

  // =====================================================
  // ERROR SCREEN
  // =====================================================

  if (error || !order) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf7f2] px-5">
        <div className="w-full max-w-md rounded-3xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <div className="text-4xl">!</div>

          <h1 className="mt-4 text-2xl font-black text-red-950">
            Unable to Load Order
          </h1>

          <p className="mt-3 text-sm leading-6 text-stone-600">
            {error || "Order information could not be found."}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={handleRetry}
              className="rounded-full bg-red-800 px-5 py-3 text-sm font-bold text-white hover:bg-red-900"
            >
              Try Again
            </button>

            <Link
              href="/dashboard/customer"
              className="rounded-full border border-orange-200 px-5 py-3 text-sm font-bold text-red-800 hover:bg-orange-50"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // =====================================================
  // ORDER DETAILS UI
  // =====================================================

  return (
    <main className="min-h-screen bg-[#faf7f2] px-5 py-8 md:px-8">
      <div className="mx-auto max-w-5xl">

        {/* PAGE HEADER */}
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/dashboard/customer"
              className="text-sm font-bold text-red-800 hover:underline"
            >
              ← Back to Dashboard
            </Link>

            <h1 className="mt-4 text-3xl font-black text-red-950 md:text-4xl">
              Order Details
            </h1>

            <p className="mt-2 text-sm text-stone-500">
              Complete information about your PizzaHub order.
            </p>
          </div>

          <Link
            href="/menu"
            className="rounded-full bg-red-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-900"
          >
            Browse Menu
          </Link>
        </div>

        {/* ORDER HEADER */}
        <section className="rounded-3xl bg-[#fff0dc] p-6 md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-orange-800">
                Order Number
              </p>

              <h2 className="mt-2 text-2xl font-black text-red-950">
                {order.orderNumber}
              </h2>

              <p className="mt-2 text-sm text-stone-600">
                Placed on {formatDate(order.createdAt)}
              </p>
            </div>

            <span
              className={`rounded-full px-5 py-2.5 text-sm font-bold ${getStatusClass(order.status)}`}
            >
              {formatStatus(order.status)}
            </span>
          </div>
        </section>

        <div className="mt-6 grid gap-6 md:grid-cols-2">

          {/* ORDERED ITEMS */}
          <section className="rounded-3xl border border-orange-100 bg-white p-6 shadow-sm md:col-span-2">
            <h2 className="text-xl font-black text-red-950">
              Ordered Items
            </h2>

            <div className="mt-5 space-y-4">
              {order.items.map((item, index) => (
                <div
                  key={`${item.menuItemId || item.itemName}-${index}`}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#fffaf3] p-5"
                >
                  <div>
                    <h3 className="font-bold text-stone-800">
                      {item.itemName}
                    </h3>

                    {item.category && (
                      <p className="mt-1 text-xs text-stone-500">
                        {item.category}
                      </p>
                    )}

                    <p className="mt-2 text-sm text-stone-600">
                      Quantity: {item.quantity} ×{" "}
                      {formatCurrency(item.unitPrice)}
                    </p>
                  </div>

                  <p className="text-lg font-black text-red-900">
                    {formatCurrency(item.lineTotal)}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 space-y-3 border-t border-orange-100 pt-5">
              <div className="flex justify-between text-sm text-stone-600">
                <span>Subtotal</span>

                <span className="font-semibold text-stone-800">
                  {formatCurrency(order.subtotal)}
                </span>
              </div>

              <div className="flex justify-between border-t border-orange-100 pt-4">
                <span className="text-lg font-black text-red-950">
                  Total Amount
                </span>

                <span className="text-2xl font-black text-red-900">
                  {formatCurrency(order.total ?? order.subtotal)}
                </span>
              </div>
            </div>
          </section>

          {/* DELIVERY INFORMATION */}
          <section className="rounded-3xl border border-orange-100 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-red-950">
              Delivery Information
            </h2>

            <div className="mt-5 space-y-5">

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Delivery Date
                </p>

                <p className="mt-2 font-bold text-red-900">
                  {formatDeliveryDate(order.deliveryDate)}
                </p>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Delivery Address
                </p>

                <p className="mt-2 font-semibold text-stone-800">
                  {order.deliveryAddress || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Contact Phone
                </p>

                <p className="mt-2 font-semibold text-stone-800">
                  {order.contactPhone || "Not provided"}
                </p>
              </div>

              {order.notes && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Additional Message
                  </p>

                  <p className="mt-2 leading-6 text-stone-700">
                    {order.notes}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* PAYMENT INFORMATION */}
          <section className="rounded-3xl border border-orange-100 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black text-red-950">
              Payment Information
            </h2>

            <div className="mt-5 space-y-5">

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Payment Method
                </p>

                <p className="mt-2 font-semibold text-stone-800">
                  {formatStatus(
                    order.paymentMethod || "cash_on_delivery"
                  )}
                </p>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Payment Status
                </p>

                <p className="mt-2 font-semibold text-stone-800">
                  {formatStatus(order.paymentStatus || "unpaid")}
                </p>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Order Status
                </p>

                <span
                  className={`mt-2 inline-flex rounded-full px-4 py-2 text-sm font-bold ${getStatusClass(order.status)}`}
                >
                  {formatStatus(order.status)}
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* FOOTER ACTIONS */}
        <div className="mt-7 flex flex-wrap justify-center gap-4">
          <Link
            href="/dashboard/customer"
            className="rounded-full border border-orange-200 bg-white px-6 py-3 text-sm font-bold text-red-800 transition hover:bg-orange-50"
          >
            My Orders
          </Link>

          <Link
            href="/menu"
            className="rounded-full bg-red-800 px-6 py-3 text-sm font-bold text-white transition hover:bg-red-900"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </main>
  );
}

// =====================================================
// PAGE WITH SUSPENSE
// =====================================================

export default function OrderDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#faf7f2]">
          <p className="font-semibold text-red-900">
            Loading order details...
          </p>
        </main>
      }
    >
      <OrderDetailsContent />
    </Suspense>
  );
}
