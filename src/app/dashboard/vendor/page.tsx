
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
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

type MenuResponse = {
  success: boolean;
  message?: string;
  total?: number;
  menuItems?: MenuItem[];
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

const navigation = [
  { label: "Overview", href: "#overview" },
  { label: "My menu items", href: "#menu-items" },
  { label: "Customer orders", href: "#orders" },
  { label: "Subscription", href: "#subscription" },
];

function formatCurrency(amount: number) {
  return `$${Number(amount || 0).toFixed(2)}`;
}

function formatStatus(status: string) {
  return status.replace(/_/g, " ").replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );
}

function getStatusClass(status: string) {
  switch (status.toLowerCase()) {
    case "approved":
      return "bg-emerald-100 text-emerald-800";
    case "rejected":
      return "bg-red-100 text-red-800";
    case "pending":
      return "bg-amber-100 text-amber-800";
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
  const [vendorName, setVendorName] = useState("Vendor");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [form, setForm] = useState<MenuForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  // Load the authenticated vendor's own menu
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
      setError("");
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

  // Schedule initial loading after the effect execution
  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (active) {
        void loadMenu();
      }
    });

    return () => {
      active = false;
    };
  }, [loadMenu]);

  const statistics = useMemo(
    () => ({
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
    }),
    [menuItems]
  );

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

  const handleRefresh = () => {
    setLoading(true);
    setError("");
    setNotice("");
    void loadMenu();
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
              Manage your restaurant menu and monitor its approval status.
            </p>

            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Total Items", value: statistics.total },
                { label: "Approved", value: statistics.approved },
                { label: "Pending Review", value: statistics.pending },
                { label: "Rejected", value: statistics.rejected },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-orange-200 bg-white/80 p-4"
                >
                  <p className="text-xs font-medium text-stone-500">
                    {item.label}
                  </p>

                  <p className="mt-2 text-2xl font-black text-red-900">
                    {loading ? "..." : item.value}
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
                  disabled={loading}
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

            {/* Loading */}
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
                      {item.ingredients.map((ingredient) => (
                        <span
                          key={ingredient}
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

          {/* Customer Orders - Pending Integration */}
          <section
            id="orders"
            className="mt-6 rounded-3xl border border-orange-100 bg-white p-6 shadow-sm"
          >
            <p className="text-sm font-bold uppercase tracking-widest text-orange-700">
              Order management
            </p>

            <h2 className="mt-2 text-xl font-black text-red-950">
              Customer Orders
            </h2>

            <p className="mt-3 text-sm leading-6 text-stone-600">
              Vendor-specific order management will be connected after
              menu ownership is included in the order records.
            </p>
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
