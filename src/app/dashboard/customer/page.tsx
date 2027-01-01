
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import API_URL from "../../../lib/api";
import { authClient } from "../../../lib/auth-client";

type OrderItem = {
  menuItemId?: string;
  itemName: string;
  category?: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  vendorStatus?: string | null;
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

type OrdersResponse = {
  success: boolean;
  message?: string;
  orders?: Order[];
};

type CancelResponse = {
  success: boolean;
  message?: string;
  order?: Order;
};

const navigation = [
  { label: "Overview", href: "#overview", active: true },
  { label: "My Orders", href: "#orders", active: false },
  { label: "Browse Menu", href: "/menu", active: false },
];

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

// Accepted = vendor confirmed the order, including later delivery stages.
const ACCEPTED_ORDER_STATUSES = [
  "confirmed",
  "preparing",
  "ready_for_pickup",
  "out_for_delivery",
  "delivered",
];

// Vendor rejection is recorded per item (vendorStatus "cancelled").
// A non-cancelled order containing a cancelled item is a partial vendor
// rejection. Fully-cancelled orders are excluded: customer-initiated
// cancellation is recorded identically (overall "cancelled"), so it
// cannot be reliably counted as rejected.
function isRejectedOrder(order: Order): boolean {
  const status = order.status.toLowerCase();

  if (status === "rejected") {
    return true;
  }

  return (
    status !== "cancelled" &&
    (order.items || []).some(
      (item) => item.vendorStatus?.toLowerCase() === "cancelled"
    )
  );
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

// =====================================================
// GET AUTHENTICATION TOKEN
// =====================================================

function getJwtSubject(token: string): string | null {
  try {
    const payloadPart = token.split(".")[1];

    if (!payloadPart) return null;

    const base64 = payloadPart
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const padded = base64.padEnd(
      Math.ceil(base64.length / 4) * 4,
      "="
    );

    const binary = window.atob(padded);
    const bytes = Uint8Array.from(
      binary,
      (character) => character.charCodeAt(0)
    );

    const payload = JSON.parse(
      new TextDecoder().decode(bytes)
    ) as { sub?: string };

    return typeof payload.sub === "string"
      ? payload.sub
      : null;
  } catch {
    return null;
  }
}

async function getAuthToken(): Promise<string> {
  const sessionResult = await authClient.getSession();

  if (
    sessionResult.error ||
    !sessionResult.data?.user
  ) {
    throw new Error(
      "Your session could not be verified. Please log in again."
    );
  }

  const sessionUser = sessionResult.data.user as {
    id: string;
  };

  const { data, error } = await authClient.token();

  if (error || !data?.token) {
    throw new Error(
      "Unable to retrieve authentication token."
    );
  }

  const tokenSubject = getJwtSubject(data.token);

  if (
    !tokenSubject ||
    tokenSubject !== sessionUser.id
  ) {
    throw new Error(
      "Your session and authentication token do not match. Please log out and sign in again."
    );
  }

  return data.token;
}
export default function CustomerDashboard() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [customerName, setCustomerName] = useState("Customer");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [cancellingOrderId, setCancellingOrderId] = useState("");
  const [cancelError, setCancelError] = useState("");

  // Derived from the customer's own loaded orders; refreshes
  // automatically after reload or cancellation state changes.
  const statistics = useMemo(() => {
    return {
      total: orders.length,
      pending: orders.filter(
        (order) => order.status.toLowerCase() === "pending"
      ).length,
      accepted: orders.filter((order) =>
        ACCEPTED_ORDER_STATUSES.includes(order.status.toLowerCase())
      ).length,
      rejected: orders.filter(isRejectedOrder).length,
    };
  }, [orders]);

  // =====================================================
  // LOAD CUSTOMER ORDERS
  // =====================================================

  const loadOrders = useCallback(async () => {
    try {
      const sessionResult = await authClient.getSession();

      if (
        sessionResult.error ||
        !sessionResult.data?.user
      ) {
        router.replace("/login");
        return;
      }

      const user = sessionResult.data.user as {
        name?: string;
        email?: string;
      };

      setCustomerName(user.name || user.email || "Customer");

      const token = await getAuthToken();

      const response = await fetch(
        `${API_URL}/api/orders/my?limit=50`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      const result: OrdersResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to load orders."
        );
      }

      setOrders(result.orders || []);
      setError("");
    } catch (err) {
      console.error("Customer dashboard error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading orders."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  // =====================================================
  // INITIAL LOAD
  // Schedule the request outside the synchronous effect body.
  // =====================================================

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadOrders();
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [loadOrders]);

  // =====================================================
  // REFRESH ORDERS
  // =====================================================

  const handleRefresh = () => {
    setLoading(true);
    setError("");
    setCancelError("");

    void loadOrders();
  };

  // =====================================================
  // CANCEL PENDING ORDER
  // =====================================================

  const handleCancelOrder = async (order: Order) => {
    if (order.status.toLowerCase() !== "pending") {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to cancel order ${order.orderNumber}?`
    );

    if (!confirmed) {
      return;
    }

    setCancellingOrderId(order._id);
    setCancelError("");

    try {
      const token = await getAuthToken();

      const response = await fetch(
        `${API_URL}/api/orders/${order._id}/cancel`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          credentials: "include",
          cache: "no-store",
        }
      );

      const result: CancelResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to cancel order."
        );
      }

      setOrders((currentOrders) =>
        currentOrders.map((currentOrder) =>
          currentOrder._id === order._id
            ? {
                ...currentOrder,
                ...(result.order || {}),
                status: result.order?.status || "cancelled",
              }
            : currentOrder
        )
      );
    } catch (err) {
      console.error("Cancel order error:", err);

      setCancelError(
        err instanceof Error
          ? err.message
          : "Something went wrong while cancelling the order."
      );
    } finally {
      setCancellingOrderId("");
    }
  };

  // =====================================================
  // DASHBOARD UI
  // =====================================================

  return (
    <main className="min-h-screen bg-[#faf7f2]">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-8 md:grid-cols-[250px_1fr] md:px-8">

        {/* SIDEBAR */}
        <aside className="h-fit rounded-3xl border border-orange-100 bg-white p-5 shadow-sm">
          <Link
            href="/"
            className="text-2xl font-black text-red-950"
          >
            PizzaHub
          </Link>

          <p className="mt-1 text-sm text-stone-500">
            Customer workspace
          </p>

          <nav className="mt-7 space-y-2">
            {navigation.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className={`block rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  item.active
                    ? "bg-red-800 text-white"
                    : "text-stone-700 hover:bg-orange-50 hover:text-red-800"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-8 rounded-2xl bg-[#fff4e5] p-4">
            <p className="text-sm font-bold text-red-950">
              Ready for pizza?
            </p>

            <p className="mt-1 text-sm leading-6 text-stone-600">
              Browse the menu and find something you love.
            </p>

            <Link
              href="/menu"
              className="mt-4 inline-flex text-sm font-bold text-red-800 underline underline-offset-4"
            >
              Explore menu
            </Link>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <div>

          {/* OVERVIEW */}
          <section
            id="overview"
            className="rounded-3xl bg-[#fff0dc] px-6 py-8 md:px-9 md:py-10"
          >
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-orange-800">
              Your account
            </p>

            <h1 className="mt-3 text-3xl font-black tracking-tight text-red-950 md:text-4xl">
              Welcome, {customerName}!
            </h1>

            <p className="mt-3 max-w-2xl leading-7 text-stone-700">
              Manage your orders and keep track of your PizzaHub
              deliveries from one place.
            </p>

            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Total Orders", value: statistics.total },
                { label: "Pending Orders", value: statistics.pending },
                { label: "Accepted Orders", value: statistics.accepted },
                { label: "Rejected Orders", value: statistics.rejected },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-orange-200 bg-white/80 px-5 py-4"
                >
                  <p className="text-sm font-medium text-stone-500">
                    {item.label}
                  </p>

                  <p className="mt-1 text-2xl font-black text-red-900">
                    {loading ? "..." : item.value}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* MY ORDERS */}
          <section
            id="orders"
            className="mt-6 rounded-3xl border border-orange-100 bg-white p-6 shadow-sm md:p-8"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-bold uppercase tracking-widest text-orange-700">
                  Order history
                </p>

                <h2 className="mt-2 text-2xl font-black text-red-950">
                  My Orders
                </h2>

                <p className="mt-2 text-sm text-stone-500">
                  View your orders and check their delivery status.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={loading || Boolean(cancellingOrderId)}
                  className="rounded-full border border-orange-200 px-5 py-3 text-sm font-bold text-red-800 transition hover:bg-orange-50 disabled:opacity-50"
                >
                  {loading ? "Refreshing..." : "Refresh"}
                </button>

                <Link
                  href="/menu"
                  className="rounded-full bg-red-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-900"
                >
                  Browse Menu
                </Link>
              </div>
            </div>

            {/* LOADING */}
            {loading && (
              <div className="mt-7 rounded-2xl bg-[#fffaf3] px-5 py-12 text-center">
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-orange-200 border-t-red-800" />

                <p className="mt-4 text-sm font-medium text-stone-600">
                  Loading your orders...
                </p>
              </div>
            )}

            {/* LOAD ERROR */}
            {!loading && error && (
              <div
                role="alert"
                className="mt-7 rounded-2xl border border-red-200 bg-red-50 p-5"
              >
                <h3 className="font-bold text-red-900">
                  Unable to load orders
                </h3>

                <p className="mt-2 text-sm text-red-700">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={handleRefresh}
                  className="mt-4 rounded-xl bg-red-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-900"
                >
                  Try Again
                </button>
              </div>
            )}

            {/* EMPTY ORDERS */}
            {!loading && !error && orders.length === 0 && (
              <div className="mt-7 rounded-2xl border border-dashed border-orange-200 bg-[#fffaf3] px-5 py-12 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-100 text-2xl">
                  🍕
                </div>

                <h3 className="mt-4 text-lg font-bold text-red-950">
                  No orders to show
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-600">
                  You haven&apos;t placed any orders yet. Explore our
                  menu and discover your next favorite pizza.
                </p>

                <Link
                  href="/menu"
                  className="mt-5 inline-flex rounded-xl bg-red-800 px-5 py-3 text-sm font-bold text-white hover:bg-red-900"
                >
                  Explore Menu
                </Link>
              </div>
            )}

            {/* CANCELLATION ERROR */}
            {!loading && !error && cancelError && (
              <div
                role="alert"
                className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                {cancelError}
              </div>
            )}

            {/* ORDER LIST */}
            {!loading && !error && orders.length > 0 && (
              <div className="mt-7 space-y-5">
                {orders.map((order) => (
                  <article
                    key={order._id}
                    className="rounded-2xl border border-orange-100 p-5 transition hover:border-orange-300"
                  >
                    {/* ORDER HEADER */}
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-widest text-stone-500">
                          Order Number
                        </p>

                        <h3 className="mt-1 text-lg font-black text-red-950">
                          {order.orderNumber}
                        </h3>

                        <p className="mt-1 text-xs text-stone-500">
                          {formatDate(order.createdAt)}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-4 py-2 text-xs font-bold ${getStatusClass(order.status)}`}
                      >
                        {formatStatus(order.status)}
                      </span>
                    </div>

                    {/* ORDERED ITEMS */}
                    <div className="mt-5 border-t border-orange-100 pt-5">
                      <h4 className="text-sm font-bold text-red-950">
                        Ordered Items
                      </h4>

                      <div className="mt-3 space-y-3">
                        {order.items.map((item, index) => (
                          <div
                            key={`${item.menuItemId || item.itemName}-${index}`}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#fffaf3] p-4"
                          >
                            <div>
                              <p className="font-bold text-stone-800">
                                {item.itemName}
                              </p>

                              <p className="mt-1 text-sm text-stone-500">
                                Quantity: {item.quantity} ×{" "}
                                {formatCurrency(item.unitPrice)}
                              </p>
                            </div>

                            <p className="font-bold text-red-900">
                              {formatCurrency(item.lineTotal)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* DELIVERY INFORMATION */}
                    <div className="mt-5 border-t border-orange-100 pt-5">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-3 text-sm">
                          <div>
                            <p className="text-stone-500">
                              Delivery Date
                            </p>

                            <p className="mt-1 font-bold text-red-900">
                              {formatDeliveryDate(order.deliveryDate)}
                            </p>
                          </div>

                          {order.deliveryAddress && (
                            <div>
                              <p className="text-stone-500">
                                Delivery Address
                              </p>

                              <p className="mt-1 font-semibold text-stone-800">
                                {order.deliveryAddress}
                              </p>
                            </div>
                          )}

                          {order.contactPhone && (
                            <div>
                              <p className="text-stone-500">
                                Contact Phone
                              </p>

                              <p className="mt-1 font-semibold text-stone-800">
                                {order.contactPhone}
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="space-y-3 text-sm">
                          <div>
                            <p className="text-stone-500">
                              Payment Method
                            </p>

                            <p className="mt-1 font-semibold text-stone-800">
                              {formatStatus(
                                order.paymentMethod || "cash_on_delivery"
                              )}
                            </p>
                          </div>

                          <div>
                            <p className="text-stone-500">
                              Payment Status
                            </p>

                            <p className="mt-1 font-semibold text-stone-800">
                              {formatStatus(
                                order.paymentStatus || "unpaid"
                              )}
                            </p>
                          </div>

                          {order.notes && (
                            <div>
                              <p className="text-stone-500">
                                Additional Message
                              </p>

                              <p className="mt-1 font-semibold text-stone-800">
                                {order.notes}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* TOTAL AND ACTIONS */}
                    <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-orange-100 pt-5">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-widest text-stone-500">
                          Total Amount
                        </p>

                        <p className="mt-1 text-2xl font-black text-red-900">
                          {formatCurrency(
                            order.total ?? order.subtotal
                          )}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <Link
                          href={`/dashboard/customer/orders/${order._id}`}
                          className="inline-flex rounded-full border border-red-800 px-5 py-2.5 text-sm font-bold text-red-800 transition hover:bg-red-50"
                        >
                          View Details
                        </Link>

                        {order.status.toLowerCase() === "pending" && (
                          <button
                            type="button"
                            onClick={() => handleCancelOrder(order)}
                            disabled={
                              Boolean(cancellingOrderId) || loading
                            }
                            className="inline-flex rounded-full bg-red-800 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-red-900 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {cancellingOrderId === order._id
                              ? "Cancelling..."
                              : "Cancel Order"}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
