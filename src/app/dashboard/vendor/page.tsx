
"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";

import API_URL from "../../../lib/api";
import { authClient } from "../../../lib/auth-client";

type MenuItem = {
  _id: string;
  itemName: string;
  category: string;
  price: number;
  location: string;
  description: string;
  ingredients: string[];
  status: string;
  createdAt?: string;
};

type VendorOrderItem = {
  menuItemId: string;
  itemName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  vendorStatus?: string | null;
};

type VendorOrder = {
  _id: string;
  orderNumber: string;
  items: VendorOrderItem[];
  vendorSubtotal: number;
  deliveryAddress?: string;
  contactPhone?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
};

type MenuResponse = {
  success: boolean;
  message?: string;
  total?: number;
  menuItems?: MenuItem[];
};

type VendorOrdersResponse = {
  success: boolean;
  message?: string;
  orders?: VendorOrder[];
  pagination?: {
    totalOrders: number;
    totalPages: number;
  };
};

type MenuForm = {
  itemName: string;
  category: string;
  price: string;
  location: string;
  description: string;
  ingredients: string;
};

const EMPTY_FORM: MenuForm = {
  itemName: "",
  category: "",
  price: "",
  location: "",
  description: "",
  ingredients: "",
};

const VENDOR_ITEM_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "ready_for_pickup",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

const navigation = [
  { label: "Overview", href: "#overview" },
  { label: "My menu items", href: "#menu-items" },
  { label: "Customer orders", href: "#orders" },
  { label: "Subscription", href: "#subscription" },
];

function formatCurrency(amount: number) {
  return `$${Number(amount || 0).toFixed(2)}`;
}

function formatDate(value?: string) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatStatus(status: string) {
  return status.replace(/_/g, " ").replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );
}

function getStatusClass(status: string) {
  switch (status.toLowerCase()) {
    case "approved":
    case "delivered":
      return "bg-emerald-100 text-emerald-800";

    case "rejected":
    case "cancelled":
      return "bg-red-100 text-red-800";

    case "pending":
      return "bg-amber-100 text-amber-800";

    case "preparing":
      return "bg-orange-100 text-orange-800";

    case "confirmed":
    case "ready_for_pickup":
      return "bg-blue-100 text-blue-800";

    case "out_for_delivery":
      return "bg-indigo-100 text-indigo-800";

    default:
      return "bg-stone-100 text-stone-700";
  }
}

async function getVendorToken(): Promise<string> {
  const response = await fetch("/api/auth/token", {
    credentials: "include",
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok || !data.token) {
    throw new Error("Unable to retrieve authentication token.");
  }

  return data.token;
}

export default function VendorDashboard() {
  const router = useRouter();

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<VendorOrder[]>([]);

  const [vendorName, setVendorName] = useState("Vendor");

  const [loading, setLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingItemKey, setUpdatingItemKey] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [form, setForm] = useState<MenuForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  // ==========================================
  // LOAD VENDOR MENU
  // ==========================================

  const loadMenu = useCallback(async () => {
    try {
      const sessionResult = await authClient.getSession();

      if (sessionResult.error || !sessionResult.data?.user) {
        router.replace("/login");
        return;
      }

      const user = sessionResult.data.user as {
        name?: string;
      };

      setVendorName(user.name || "Vendor");

      const token = await getVendorToken();

      const response = await fetch(
        `${API_URL}/api/vendor/menu/my`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      const result: MenuResponse = await response.json();

      if (response.status === 403) {
        throw new Error("Vendor access required.");
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to load menu.");
      }

      setMenuItems(result.menuItems || []);
    } catch (err) {
      console.error("Vendor menu error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your menu."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  // ==========================================
  // LOAD VENDOR ORDERS
  // ==========================================

  const loadOrders = useCallback(async () => {
    try {
      const token = await getVendorToken();

      const response = await fetch(
        `${API_URL}/api/orders/vendor/my`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      const result: VendorOrdersResponse = await response.json();

      if (response.status === 403) {
        throw new Error("Vendor access required to view orders.");
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to load vendor orders.");
      }

      setOrders(result.orders || []);
    } catch (err) {
      console.error("Vendor orders error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load vendor orders."
      );
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  // ==========================================
  // INITIAL DATA LOADING
  // ==========================================

  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (active) {
        void loadMenu();
        void loadOrders();
      }
    });

    return () => {
      active = false;
    };
  }, [loadMenu, loadOrders]);

  // ==========================================
  // DASHBOARD STATISTICS
  // ==========================================

  const statistics = useMemo(() => {
    const totalOrderItems = orders.reduce(
      (total, order) => total + order.items.length,
      0
    );

    const pendingOrders = orders.filter((order) =>
      order.items.some((item) => item.vendorStatus === "pending")
    ).length;

    const completedItems = orders.reduce(
      (total, order) =>
        total +
        order.items.filter(
          (item) => item.vendorStatus === "delivered"
        ).length,
      0
    );

    return {
      total: menuItems.length,
      approved: menuItems.filter(
        (item) => item.status === "approved"
      ).length,
      pending: menuItems.filter(
        (item) => item.status === "pending"
      ).length,
      rejected: menuItems.filter(
        (item) => item.status === "rejected"
      ).length,
      totalOrders: orders.length,
      totalOrderItems,
      pendingOrders,
      completedItems,
    };
  }, [menuItems, orders]);

  // ==========================================
  // MENU FORM
  // ==========================================

  const updateField = (
    field: keyof MenuForm,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setNotice("");

      const ingredients = form.ingredients
        .split(/\n|,/)
        .map((item) => item.trim())
        .filter(Boolean);

      const payload = {
        itemName: form.itemName.trim(),
        category: form.category.trim(),
        price: Number(form.price),
        location: form.location.trim(),
        description: form.description.trim(),
        ingredients,
      };

      const token = await getVendorToken();

      const endpoint = editingId
        ? `${API_URL}/api/vendor/menu/${editingId}`
        : `${API_URL}/api/vendor/menu`;

      const response = await fetch(endpoint, {
        method: editingId ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (response.status === 403) {
        throw new Error("You are not authorized to manage this menu.");
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Menu operation failed.");
      }

      setNotice(
        editingId
          ? "Menu item updated and submitted for admin approval."
          : "New pizza submitted successfully for admin approval."
      );

      resetForm();

      await loadMenu();
    } catch (err) {
      console.error("Menu save error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to save menu item."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item: MenuItem) => {
    setEditingId(item._id);
    setShowForm(true);
    setNotice("");
    setError("");

    setForm({
      itemName: item.itemName,
      category: item.category,
      price: String(item.price),
      location: item.location,
      description: item.description,
      ingredients: item.ingredients.join("\n"),
    });

    document
      .getElementById("menu-form")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const handleDelete = async (item: MenuItem) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${item.itemName}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(item._id);
      setError("");
      setNotice("");

      const token = await getVendorToken();

      const response = await fetch(
        `${API_URL}/api/vendor/menu/${item._id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to delete menu item.");
      }

      setMenuItems((previous) =>
        previous.filter((menuItem) => menuItem._id !== item._id)
      );

      if (editingId === item._id) {
        resetForm();
      }

      setNotice("Menu item deleted successfully.");
    } catch (err) {
      console.error("Menu delete error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to delete menu item."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // ==========================================
  // UPDATE VENDOR ORDER ITEM STATUS
  // ==========================================

  const updateVendorOrderStatus = async (
    order: VendorOrder,
    item: VendorOrderItem,
    newStatus: string
  ) => {
    if (!VENDOR_ITEM_STATUSES.includes(newStatus)) {
      return;
    }

    const itemKey = `${order._id}:${item.menuItemId}`;

    try {
      setUpdatingItemKey(itemKey);
      setError("");
      setNotice("");

      const token = await getVendorToken();

      const response = await fetch(
        `${API_URL}/api/orders/vendor/${order._id}/items/${item.menuItemId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: newStatus,
          }),
        }
      );

      const result = await response.json();

      if (response.status === 403) {
        throw new Error("You cannot update another vendor's order.");
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to update order item status."
        );
      }

      // Update only this vendor's returned order.
      setOrders((previous) =>
        previous.map((previousOrder) =>
          previousOrder._id === order._id
            ? {
                ...previousOrder,
                items: previousOrder.items.map((previousItem) =>
                  previousItem.menuItemId === item.menuItemId
                    ? {
                        ...previousItem,
                        vendorStatus: newStatus,
                      }
                    : previousItem
                ),
              }
            : previousOrder
        )
      );

      setNotice(
        `${item.itemName} order status updated to ${formatStatus(newStatus)}.`
      );
    } catch (err) {
      console.error("Vendor order update error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to update order status."
      );
    } finally {
      setUpdatingItemKey(null);
    }
  };

  // ==========================================
  // REFRESH DASHBOARD
  // ==========================================

  const handleRefresh = () => {
    setLoading(true);
    setOrdersLoading(true);
    setError("");
    setNotice("");

    void loadMenu();
    void loadOrders();
  };

  return (
    <main className="min-h-screen bg-[#faf7f2]">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-8 md:grid-cols-[250px_1fr] md:px-8">

        {/* Sidebar */}
        <aside className="h-fit rounded-3xl border border-orange-100 bg-white p-5 shadow-sm">
          <Link href="/" className="text-2xl font-black text-red-950">
            PizzaHub
          </Link>

          <p className="mt-1 text-sm text-stone-500">
            Restaurant workspace
          </p>

          <nav className="mt-7 space-y-2">
            {navigation.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="block rounded-xl px-4 py-3 text-sm font-semibold text-stone-700 transition hover:bg-orange-50 hover:text-red-800"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="mt-8 rounded-2xl bg-[#fff4e5] p-4">
            <p className="text-sm font-bold text-red-950">
              Your restaurant menu
            </p>

            <p className="mt-1 text-sm leading-6 text-stone-600">
              Approved menu items are visible to customers.
            </p>

            <Link
              href="/menu"
              className="mt-4 inline-flex text-sm font-bold text-red-800 underline underline-offset-4"
            >
              View public menu
            </Link>
          </div>
        </aside>

        {/* Main Content */}
        <div>
          {/* Overview */}
          <section
            id="overview"
            className="rounded-3xl bg-[#fff0dc] px-6 py-8 md:px-9 md:py-10"
          >
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-orange-800">
              Restaurant workspace
            </p>

            <h1 className="mt-3 text-3xl font-black tracking-tight text-red-950 md:text-4xl">
              Welcome, {vendorName}!
            </h1>

            <p className="mt-3 max-w-2xl leading-7 text-stone-700">
              Manage your menu, process customer orders and monitor
              your restaurant activity.
            </p>

            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Menu Items", value: statistics.total },
                { label: "Approved", value: statistics.approved },
                { label: "Pending Review", value: statistics.pending },
                { label: "Rejected", value: statistics.rejected },
                { label: "Customer Orders", value: statistics.totalOrders },
                { label: "Pending Orders", value: statistics.pendingOrders },
                { label: "Ordered Items", value: statistics.totalOrderItems },
                { label: "Delivered Items", value: statistics.completedItems },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-orange-200 bg-white/80 p-4"
                >
                  <p className="text-xs font-medium text-stone-500">
                    {item.label}
                  </p>

                  <p className="mt-2 text-2xl font-black text-red-900">
                    {loading || ordersLoading ? "..." : item.value}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Notifications */}
          {error && (
            <div
              role="alert"
              className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
            >
              {notice}
            </div>
          )}

          {/* Menu Management */}
          <section
            id="menu-items"
            className="mt-6 rounded-3xl border border-orange-100 bg-white p-6 shadow-sm md:p-8"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-bold uppercase tracking-widest text-orange-700">
                  Restaurant menu
                </p>

                <h2 className="mt-2 text-2xl font-black text-red-950">
                  My Menu Items
                </h2>

                <p className="mt-2 text-sm text-stone-500">
                  Add, edit and manage your restaurant s pizzas.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={loading || ordersLoading}
                  className="rounded-full border border-orange-200 px-4 py-3 text-sm font-bold text-red-800 hover:bg-orange-50 disabled:opacity-50"
                >
                  Refresh
                </button>

                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setShowForm(true);
                    setError("");
                    setNotice("");
                  }}
                  className="rounded-full bg-red-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-900"
                >
                  + Add Pizza
                </button>
              </div>
            </div>

            {/* Add / Edit Form */}
            {showForm && (
              <form
                id="menu-form"
                onSubmit={handleSubmit}
                className="mt-7 rounded-2xl border border-orange-200 bg-[#fffaf3] p-5 md:p-7"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-xl font-black text-red-950">
                    {editingId ? "Edit Pizza" : "Add New Pizza"}
                  </h3>

                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-sm font-semibold text-stone-500 hover:text-red-800"
                  >
                    Cancel
                  </button>
                </div>

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="itemName" className="mb-2 block text-sm font-semibold text-stone-700">
                      Pizza Name
                    </label>

                    <input
                      id="itemName"
                      value={form.itemName}
                      onChange={(e) => updateField("itemName", e.target.value)}
                      placeholder="e.g. Chicken Supreme Pizza"
                      minLength={3}
                      maxLength={80}
                      required
                      className="w-full rounded-xl border border-orange-200 bg-white px-4 py-3 outline-none focus:border-red-700"
                    />
                  </div>

                  <div>
                    <label htmlFor="category" className="mb-2 block text-sm font-semibold text-stone-700">
                      Category
                    </label>

                    <select
                      id="category"
                      value={form.category}
                      onChange={(e) => updateField("category", e.target.value)}
                      required
                      className="w-full rounded-xl border border-orange-200 bg-white px-4 py-3 outline-none focus:border-red-700"
                    >
                      <option value="">Select Category</option>
                      <option value="Classic Pizzas">Classic Pizzas</option>
                      <option value="Meat Lovers">Meat Lovers</option>
                      <option value="Vegetarian Pizzas">Vegetarian Pizzas</option>
                      <option value="Premium Pizzas">Premium Pizzas</option>
                      <option value="Special Pizzas">Special Pizzas</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="price" className="mb-2 block text-sm font-semibold text-stone-700">
                      Price (USD)
                    </label>

                    <input
                      id="price"
                      type="number"
                      min="0.01"
                      max="100000"
                      step="0.01"
                      value={form.price}
                      onChange={(e) => updateField("price", e.target.value)}
                      placeholder="15.00"
                      required
                      className="w-full rounded-xl border border-orange-200 bg-white px-4 py-3 outline-none focus:border-red-700"
                    />
                  </div>

                  <div>
                    <label htmlFor="location" className="mb-2 block text-sm font-semibold text-stone-700">
                      Restaurant Location
                    </label>

                    <input
                      id="location"
                      value={form.location}
                      onChange={(e) => updateField("location", e.target.value)}
                      placeholder="e.g. Dhaka"
                      minLength={2}
                      maxLength={100}
                      required
                      className="w-full rounded-xl border border-orange-200 bg-white px-4 py-3 outline-none focus:border-red-700"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="description" className="mb-2 block text-sm font-semibold text-stone-700">
                      Description
                    </label>

                    <textarea
                      id="description"
                      value={form.description}
                      onChange={(e) => updateField("description", e.target.value)}
                      placeholder="Describe your pizza..."
                      minLength={10}
                      maxLength={1000}
                      required
                      rows={4}
                      className="w-full resize-y rounded-xl border border-orange-200 bg-white px-4 py-3 outline-none focus:border-red-700"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="ingredients" className="mb-2 block text-sm font-semibold text-stone-700">
                      Ingredients
                    </label>

                    <textarea
                      id="ingredients"
                      value={form.ingredients}
                      onChange={(e) => updateField("ingredients", e.target.value)}
                      placeholder={"Mozzarella\nTomato\nBasil"}
                      rows={4}
                      required
                      className="w-full resize-y rounded-xl border border-orange-200 bg-white px-4 py-3 outline-none focus:border-red-700"
                    />

                    <p className="mt-2 text-xs text-stone-500">
                      Enter each ingredient on a new line or separate them with commas.
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-red-800 px-6 py-3 font-bold text-white transition hover:bg-red-900 disabled:opacity-50"
                  >
                    {saving
                      ? "Saving..."
                      : editingId
                        ? "Update Pizza"
                        : "Submit Pizza"}
                  </button>

                  <button
                    type="button"
                    onClick={resetForm}
                    disabled={saving}
                    className="rounded-xl border border-orange-200 px-6 py-3 font-semibold text-stone-700 hover:bg-orange-50"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* Menu Loading */}
            {loading && (
              <div className="mt-7 rounded-2xl bg-[#fffaf3] px-5 py-12 text-center">
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-orange-200 border-t-red-800" />

                <p className="mt-4 text-sm text-stone-600">
                  Loading your menu...
                </p>
              </div>
            )}

            {/* Empty Menu */}
            {!loading && !error && menuItems.length === 0 && (
              <div className="mt-7 rounded-2xl border border-dashed border-orange-200 bg-[#fffaf3] px-5 py-12 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-100 text-2xl">
                  🍕
                </div>

                <h3 className="mt-4 text-lg font-bold text-red-950">
                  Your menu is empty
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-600">
                  Add your first pizza to start building your restaurant menu.
                </p>

                <button
                  type="button"
                  onClick={() => setShowForm(true)}
                  className="mt-5 rounded-xl bg-red-800 px-5 py-3 text-sm font-bold text-white hover:bg-red-900"
                >
                  Add Your First Pizza
                </button>
              </div>
            )}

            {/* Menu Items */}
            {!loading && menuItems.length > 0 && (
              <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {menuItems.map((item) => (
                  <article
                    key={item._id}
                    className="flex flex-col rounded-2xl border border-orange-100 p-5 transition hover:border-orange-300"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-xl">
                        🍕
                      </div>

                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-bold ${getStatusClass(item.status)}`}
                      >
                        {formatStatus(item.status)}
                      </span>
                    </div>

                    <h3 className="mt-4 text-lg font-black text-red-950">
                      {item.itemName}
                    </h3>

                    <p className="mt-1 text-sm text-stone-500">
                      {item.category} · {item.location}
                    </p>

                    <p className="mt-3 line-clamp-3 text-sm leading-6 text-stone-600">
                      {item.description}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {item.ingredients.map((ingredient, index) => (
                        <span
                          key={`${ingredient}-${index}`}
                          className="rounded-full bg-orange-50 px-3 py-1 text-xs text-stone-600"
                        >
                          {ingredient}
                        </span>
                      ))}
                    </div>

                    <div className="mt-auto flex items-center justify-between gap-3 border-t border-orange-100 pt-5">
                      <p className="text-xl font-black text-red-900">
                        {formatCurrency(item.price)}
                      </p>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(item)}
                          className="rounded-lg border border-orange-200 px-3 py-2 text-xs font-bold text-red-800 hover:bg-orange-50"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleDelete(item)}
                          disabled={deletingId === item._id}
                          className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          {deletingId === item._id ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* CUSTOMER ORDERS */}
          <section
            id="orders"
            className="mt-6 rounded-3xl border border-orange-100 bg-white p-6 shadow-sm md:p-8"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-bold uppercase tracking-widest text-orange-700">
                  Order management
                </p>

                <h2 className="mt-2 text-2xl font-black text-red-950">
                  Customer Orders
                </h2>

                <p className="mt-2 text-sm text-stone-500">
                  View orders containing your restaurant s pizzas and
                  manage their preparation status.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setOrdersLoading(true);
                  setError("");
                  void loadOrders();
                }}
                disabled={ordersLoading}
                className="rounded-full border border-orange-200 px-5 py-3 text-sm font-bold text-red-800 hover:bg-orange-50 disabled:opacity-50"
              >
                {ordersLoading ? "Loading..." : "Refresh Orders"}
              </button>
            </div>

            {/* Orders Loading */}
            {ordersLoading && (
              <div className="mt-7 rounded-2xl bg-[#fffaf3] px-5 py-12 text-center">
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-orange-200 border-t-red-800" />

                <p className="mt-4 text-sm text-stone-600">
                  Loading customer orders...
                </p>
              </div>
            )}

            {/* Empty Orders */}
            {!ordersLoading && orders.length === 0 && (
              <div className="mt-7 rounded-2xl border border-dashed border-orange-200 bg-[#fffaf3] px-5 py-12 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-100 text-2xl">
                  📦
                </div>

                <h3 className="mt-4 text-lg font-bold text-red-950">
                  No customer orders yet
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-600">
                  Orders containing your approved pizzas will appear
                  here when customers place them.
                </p>
              </div>
            )}

            {/* Vendor Orders */}
            {!ordersLoading && orders.length > 0 && (
              <div className="mt-7 space-y-5">
                {orders.map((order) => (
                  <article
                    key={order._id}
                    className="rounded-2xl border border-orange-100 p-5 transition hover:border-orange-300"
                  >
                    {/* Order Header */}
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

                      <div className="rounded-xl bg-[#fff4e5] px-4 py-3">
                        <p className="text-xs text-stone-500">
                          Your Order Subtotal
                        </p>

                        <p className="mt-1 text-xl font-black text-red-900">
                          {formatCurrency(order.vendorSubtotal)}
                        </p>
                      </div>
                    </div>

                    {/* Delivery Details */}
                    <div className="mt-5 grid gap-3 rounded-xl bg-[#fffaf3] p-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                          Contact Phone
                        </p>

                        <p className="mt-1 text-sm font-semibold text-stone-800">
                          {order.contactPhone || "Not provided"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                          Delivery Address
                        </p>

                        <p className="mt-1 text-sm font-semibold text-stone-800">
                          {order.deliveryAddress || "Not provided"}
                        </p>
                      </div>
                    </div>

                    {/* Vendor's Order Items */}
                    <div className="mt-5">
                      <h4 className="text-sm font-bold text-red-950">
                        Your Pizza Items
                      </h4>

                      <div className="mt-3 space-y-4">
                        {order.items.map((item, index) => {
                          const itemKey = `${order._id}:${item.menuItemId}`;

                          return (
                            <div
                              key={`${item.menuItemId}-${index}`}
                              className="rounded-xl border border-orange-100 p-4"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <h5 className="font-bold text-stone-800">
                                    {item.itemName}
                                  </h5>

                                  <p className="mt-1 text-sm text-stone-500">
                                    {item.quantity} × {formatCurrency(item.unitPrice)}
                                  </p>
                                </div>

                                <p className="font-bold text-red-900">
                                  {formatCurrency(item.lineTotal)}
                                </p>
                              </div>

                              <div className="mt-4 border-t border-orange-100 pt-4">
                                <label
                                  htmlFor={`vendor-status-${itemKey}`}
                                  className="mb-2 block text-xs font-bold uppercase tracking-widest text-stone-500"
                                >
                                  Pizza Order Status
                                </label>

                                <select
                                  id={`vendor-status-${itemKey}`}
                                  value={item.vendorStatus || "pending"}
                                  disabled={updatingItemKey === itemKey}
                                  onChange={(event) =>
                                    void updateVendorOrderStatus(
                                      order,
                                      item,
                                      event.target.value
                                    )
                                  }
                                  className="w-full rounded-xl border border-orange-200 bg-white px-4 py-3 text-sm font-semibold text-stone-700 outline-none focus:border-red-700 disabled:opacity-50 sm:max-w-xs"
                                >
                                  {VENDOR_ITEM_STATUSES.map((status) => (
                                    <option key={status} value={status}>
                                      {formatStatus(status)}
                                    </option>
                                  ))}
                                </select>

                                {updatingItemKey === itemKey && (
                                  <p className="mt-2 text-xs font-medium text-orange-700">
                                    Updating status...
                                  </p>
                                )}

                                {updatingItemKey !== itemKey && (
                                  <span
                                    className={`mt-3 inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${getStatusClass(item.vendorStatus || "pending")}`}
                                  >
                                    {formatStatus(item.vendorStatus || "pending")}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {order.notes && (
                      <div className="mt-4 rounded-xl bg-orange-50 p-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                          Customer Notes
                        </p>

                        <p className="mt-2 text-sm text-stone-700">
                          {order.notes}
                        </p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Subscription */}
          <section
            id="subscription"
            className="mt-6 rounded-3xl border border-orange-100 bg-white p-6 shadow-sm"
          >
            <p className="text-sm font-bold uppercase tracking-widest text-orange-700">
              Plan information
            </p>

            <h2 className="mt-2 text-xl font-black text-red-950">
              Subscription
            </h2>

            <p className="mt-3 text-sm leading-6 text-stone-600">
              Vendor subscription plans and payment features will be
              connected in a later step.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
