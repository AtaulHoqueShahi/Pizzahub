
"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ChangeEvent,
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
  imageUrl?: string;
  status: string;
  isAvailable?: boolean;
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
  status?: string;
  items: VendorOrderItem[];
  vendorSubtotal: number;
  deliveryDate?: string;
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

type VendorSubscription = {
  status?: string;
  currentPeriodEnd?: number | null;
  stripeSubscriptionId?: string;
  cancelAtPeriodEnd?: boolean;
};

type SubscriptionResponse = {
  success: boolean;
  message?: string;
  isPremium?: boolean;
  subscription?: VendorSubscription | null;
};

type CheckoutSessionResponse = {
  success: boolean;
  message?: string;
  checkoutUrl?: string;
};

type ImageUploadResponse = {
  success: boolean;
  message?: string;
  imageUrl?: string;
  displayUrl?: string;
};

type MenuForm = {
  itemName: string;
  category: string;
  price: string;
  location: string;
  description: string;
  ingredients: string;
  imageUrl: string;
};

const EMPTY_FORM: MenuForm = {
  itemName: "",
  category: "",
  price: "",
  location: "",
  description: "",
  ingredients: "",
  imageUrl: "",
};

const VENDOR_ITEM_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "ready_for_pickup",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;

const VENDOR_STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing"],
  preparing: ["ready_for_pickup"],
  ready_for_pickup: ["out_for_delivery"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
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

function formatSubscriptionDate(timestamp?: number | null) {
  if (!timestamp) return "Not available";

  return formatDate(
    new Date(timestamp * 1000).toISOString()
  );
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
    case "active":
    case "trialing":
      return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300";

    case "rejected":
    case "cancelled":
    case "unpaid":
      return "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300";

    case "pending":
    case "incomplete":
      return "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300";

    case "preparing":
      return "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300";

    case "confirmed":
    case "ready_for_pickup":
      return "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300";

    case "out_for_delivery":
      return "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300";

    default:
      return "bg-stone-100 text-stone-700 dark:bg-slate-700 dark:text-slate-200";
  }
}

function getCurrentVendorStatus(status?: string | null) {
  if (
    status &&
    VENDOR_ITEM_STATUSES.includes(
      status as (typeof VENDOR_ITEM_STATUSES)[number]
    )
  ) {
    return status;
  }

  return "pending";
}

function getNextVendorStatuses(status?: string | null) {
  const currentStatus = getCurrentVendorStatus(status);

  return VENDOR_STATUS_TRANSITIONS[currentStatus] || [];
}

function isTerminalOrderStatus(status?: string | null) {
  const normalizedStatus = String(status || "").toLowerCase();

  return (
    normalizedStatus === "cancelled" ||
    normalizedStatus === "delivered"
  );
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
  const [availabilityUpdatingId, setAvailabilityUpdatingId] =
    useState<string | null>(null);
  const [updatingItemKey, setUpdatingItemKey] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [form, setForm] = useState<MenuForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");

  const [subscription, setSubscription] =
    useState<VendorSubscription | null>(null);

  const [isPremium, setIsPremium] = useState(false);
  const [subscriptionLoading, setSubscriptionLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [cancellingSubscription, setCancellingSubscription] =
    useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [subscriptionError, setSubscriptionError] = useState("");

  // =====================================================
  // LOAD VENDOR MENU
  // =====================================================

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

  // =====================================================
  // LOAD VENDOR ORDERS
  // =====================================================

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

  // =====================================================
  // LOAD VENDOR SUBSCRIPTION STATUS
  // =====================================================

  const loadSubscription = useCallback(async () => {
    try {
      setSubscriptionError("");

      const token = await getVendorToken();

      const response = await fetch(
        `${API_URL}/api/vendor/subscription/status`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      const result: SubscriptionResponse = await response.json();

      if (response.status === 403) {
        throw new Error("Vendor access required.");
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to load subscription status."
        );
      }

      setSubscription(result.subscription || null);
      setIsPremium(result.isPremium === true);
    } catch (err) {
      console.error("Subscription status error:", err);

      setSubscriptionError(
        err instanceof Error
          ? err.message
          : "Unable to load subscription status."
      );
    } finally {
      setSubscriptionLoading(false);
    }
  }, []);

  // =====================================================
  // START STRIPE CHECKOUT
  // =====================================================

  const handleSubscribe = async () => {
    try {
      setCheckoutLoading(true);
      setSubscriptionError("");
      setNotice("");

      const token = await getVendorToken();

      const response = await fetch(
        `${API_URL}/api/vendor/subscription/create-checkout-session`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({}),
        }
      );

      const result: CheckoutSessionResponse =
        await response.json();

      if (response.status === 403) {
        throw new Error("Only vendors can subscribe to Premium.");
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to start Premium checkout."
        );
      }

      if (!result.checkoutUrl) {
        throw new Error("Stripe checkout URL was not returned.");
      }

      window.location.assign(result.checkoutUrl);
    } catch (err) {
      console.error("Premium checkout error:", err);

      setSubscriptionError(
        err instanceof Error
          ? err.message
          : "Unable to start Premium checkout."
      );

      setCheckoutLoading(false);
    }
  };

  // =====================================================
  // SCHEDULE SUBSCRIPTION CANCELLATION (PERIOD END)
  // =====================================================

  const handleCancelSubscription = async () => {
    try {
      setCancellingSubscription(true);
      setSubscriptionError("");
      setNotice("");

      const token = await getVendorToken();

      const response = await fetch(
        `${API_URL}/api/vendor/subscription/cancel`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({}),
        }
      );

      const result: SubscriptionResponse = await response.json();

      if (response.status === 409) {
        // Cancellation was already scheduled (here or at Stripe).
        if (result.subscription) {
          setSubscription(result.subscription);
        }
        setShowCancelConfirm(false);
        setNotice(
          result.message ||
            "Cancellation is already scheduled for the end of the current period."
        );
        void loadSubscription();
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to schedule subscription cancellation."
        );
      }

      if (result.subscription) {
        setSubscription(result.subscription);
      }

      setShowCancelConfirm(false);
      setNotice(
        "Cancellation scheduled. Premium remains active until the end of the current billing period."
      );
      void loadSubscription();
    } catch (err) {
      console.error("Subscription cancellation error:", err);

      setSubscriptionError(
        err instanceof Error
          ? err.message
          : "Unable to schedule subscription cancellation."
      );
    } finally {
      setCancellingSubscription(false);
    }
  };

  // =====================================================
  // INITIAL DATA LOADING
  // =====================================================

  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (!active) return;

      void loadMenu();
      void loadOrders();
      void loadSubscription();
    });

    return () => {
      active = false;
    };
  }, [loadMenu, loadOrders, loadSubscription]);

  // =====================================================
  // HANDLE STRIPE RETURN URL
  // =====================================================

  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (!active) return;

      const params = new URLSearchParams(window.location.search);
      const checkoutStatus = params.get("subscription");

      if (checkoutStatus === "success") {
        setNotice(
          "Checkout completed. Your Premium status will update after Stripe confirms the subscription."
        );

        void loadSubscription();
      }

      if (checkoutStatus === "cancelled") {
        setSubscriptionError(
          "Premium checkout was cancelled. No subscription was activated."
        );
      }
    });

    return () => {
      active = false;
    };
  }, [loadSubscription]);

  // =====================================================
  // DASHBOARD STATISTICS
  // =====================================================

  const statistics = useMemo(() => {
    const totalOrderItems = orders.reduce(
      (total, order) => total + order.items.length,
      0
    );

    const pendingOrders = orders.filter((order) =>
      order.items.some(
        (item) =>
          getCurrentVendorStatus(item.vendorStatus) === "pending" &&
          !isTerminalOrderStatus(order.status)
      )
    ).length;

    const completedItems = orders.reduce(
      (total, order) =>
        total +
        order.items.filter(
          (item) =>
            getCurrentVendorStatus(item.vendorStatus) === "delivered" ||
            String(order.status || "").toLowerCase() === "delivered"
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

  // =====================================================
  // IMAGE SELECTION AND PREVIEW
  // =====================================================

  const handleImageChange = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG and WEBP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must not exceed 5MB.");
      event.target.value = "";
      return;
    }

    setError("");
    setNotice("");
    setSelectedImage(file);

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImagePreview(reader.result);
      }
    };

    reader.onerror = () => {
      setError("Could not preview this image.");
    };

    reader.readAsDataURL(file);
  };

  // =====================================================
  // MENU FORM
  // =====================================================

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
    setSelectedImage(null);
    setImagePreview("");
  };

  // =====================================================
  // UPLOAD IMAGE TO IMGBB
  // =====================================================

  const uploadMenuImage = async (
    file: File,
    token: string
  ): Promise<string> => {
    const formData = new FormData();

    formData.append("image", file);

    const response = await fetch(
      `${API_URL}/api/vendor/upload-image`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
        cache: "no-store",
      }
    );

    const result: ImageUploadResponse = await response.json();

    if (!response.ok || !result.success || !result.imageUrl) {
      throw new Error(
        result.message || "Failed to upload pizza image."
      );
    }

    return result.imageUrl;
  };

  // =====================================================
  // ADD / EDIT MENU ITEM
  // =====================================================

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

      const token = await getVendorToken();

      let finalImageUrl = form.imageUrl;

      if (selectedImage) {
        setNotice("Uploading pizza image...");

        finalImageUrl = await uploadMenuImage(
          selectedImage,
          token
        );
      }

      const payload = {
        itemName: form.itemName.trim(),
        category: form.category.trim(),
        price: Number(form.price),
        location: form.location.trim(),
        description: form.description.trim(),
        ingredients,
        imageUrl: finalImageUrl,
      };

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

      setNotice("");
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // EDIT MENU ITEM
  // =====================================================

  const handleEdit = (item: MenuItem) => {
    setEditingId(item._id);
    setShowForm(true);
    setNotice("");
    setError("");
    setSelectedImage(null);

    setImagePreview(item.imageUrl || "");

    setForm({
      itemName: item.itemName,
      category: item.category,
      price: String(item.price),
      location: item.location,
      description: item.description,
      ingredients: item.ingredients.join("\n"),
      imageUrl: item.imageUrl || "",
    });

    document
      .getElementById("menu-form")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  // =====================================================
  // DELETE MENU ITEM
  // =====================================================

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

  // =====================================================
  // UPDATE MENU AVAILABILITY
  // =====================================================

  const handleAvailabilityToggle = async (item: MenuItem) => {
    if (item.status !== "approved") {
      setError("Only approved menu items can change availability.");
      return;
    }

    const nextAvailability = item.isAvailable === false;

    try {
      setAvailabilityUpdatingId(item._id);
      setError("");
      setNotice("");

      const token = await getVendorToken();

      const response = await fetch(
        `${API_URL}/api/vendor/menu/${item._id}/availability`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            isAvailable: nextAvailability,
          }),
        }
      );

      const result = await response.json();

      if (response.status === 403) {
        throw new Error("You are not authorized to update this menu item.");
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to update menu availability."
        );
      }

      setMenuItems((previous) =>
        previous.map((menuItem) =>
          menuItem._id === item._id
            ? {
                ...menuItem,
                isAvailable: nextAvailability,
              }
            : menuItem
        )
      );

      setNotice(
        nextAvailability
          ? `${item.itemName} is now available to customers.`
          : `${item.itemName} is now unavailable to customers.`
      );
    } catch (err) {
      console.error("Menu availability error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to update menu availability."
      );
    } finally {
      setAvailabilityUpdatingId(null);
    }
  };

  // =====================================================
  // UPDATE VENDOR ORDER ITEM STATUS
  // =====================================================

  const updateVendorOrderStatus = async (
    order: VendorOrder,
    item: VendorOrderItem,
    newStatus: string
  ) => {
    if (isTerminalOrderStatus(order.status)) {
      setError(
        `This order is already ${formatStatus(
          String(order.status)
        )} and cannot be changed.`
      );
      return;
    }

    const currentStatus = getCurrentVendorStatus(
      item.vendorStatus
    );

    const allowedStatuses =
      getNextVendorStatuses(currentStatus);

    if (!allowedStatuses.includes(newStatus)) {
      setError(
        `Invalid status change. Current status: ${formatStatus(currentStatus)}.`
      );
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

      const returnedOrder =
        result.order as VendorOrder | undefined;

      const returnedItem = returnedOrder?.items?.find(
        (returned) =>
          String(returned.menuItemId) === String(item.menuItemId)
      );

      const finalItemStatus =
        returnedItem?.vendorStatus || newStatus;

      setOrders((previous) =>
        previous.map((previousOrder) =>
          previousOrder._id === order._id
            ? {
                ...previousOrder,
                status:
                  returnedOrder?.status ||
                  previousOrder.status,
                items: previousOrder.items.map((previousItem) =>
                  String(previousItem.menuItemId) ===
                  String(item.menuItemId)
                    ? {
                        ...previousItem,
                        vendorStatus: finalItemStatus,
                      }
                    : previousItem
                ),
              }
            : previousOrder
        )
      );

      const actionText =
        currentStatus === "pending" &&
        newStatus === "confirmed"
          ? "accepted"
          : currentStatus === "pending" &&
              newStatus === "cancelled"
            ? "rejected"
            : `updated to ${formatStatus(finalItemStatus)}`;

      setNotice(
        `${item.itemName} order ${actionText} successfully.`
      );
    } catch (err) {
      console.error("Vendor order update error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to update order status."
      );

      void loadOrders();
    } finally {
      setUpdatingItemKey(null);
    }
  };

  // =====================================================
  // REFRESH DASHBOARD
  // =====================================================

  const handleRefresh = () => {
    setLoading(true);
    setOrdersLoading(true);
    setSubscriptionLoading(true);

    setError("");
    setNotice("");
    setSubscriptionError("");

    void loadMenu();
    void loadOrders();
    void loadSubscription();
  };

  const handleRefreshSubscription = () => {
    setSubscriptionLoading(true);
    void loadSubscription();
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <main className="min-h-screen bg-[#faf7f2] transition-colors duration-200 dark:bg-slate-950">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-8 md:grid-cols-[250px_1fr] md:px-8">

        {/* SIDEBAR */}
        <aside className="h-fit rounded-3xl border border-orange-100 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <Link
            href="/"
            className="text-2xl font-black text-red-950 dark:text-orange-300"
          >
            PizzaHub
          </Link>

          <p className="mt-1 text-sm text-stone-500 dark:text-slate-400">
            Restaurant workspace
          </p>

          <nav className="mt-7 space-y-2">
            {navigation.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="block rounded-xl px-4 py-3 text-sm font-semibold text-stone-700 transition hover:bg-orange-50 hover:text-red-800 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-orange-300"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="mt-8 rounded-2xl bg-[#fff4e5] p-4 dark:bg-slate-800">
            <p className="text-sm font-bold text-red-950 dark:text-orange-200">
              Your restaurant menu
            </p>

            <p className="mt-1 text-sm leading-6 text-stone-600 dark:text-slate-300">
              Approved menu items are visible to customers.
            </p>

            <Link
              href="/menu"
              className="mt-4 inline-flex text-sm font-bold text-red-800 underline underline-offset-4 dark:text-orange-300"
            >
              View public menu
            </Link>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <div>

          {/* OVERVIEW */}
          <section
            id="overview"
            className="rounded-3xl bg-[#fff0dc] px-6 py-8 transition-colors duration-200 dark:border dark:border-slate-700 dark:bg-slate-900 md:px-9 md:py-10"
          >
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-orange-800 dark:text-orange-300">
              Restaurant workspace
            </p>

            <h1 className="mt-3 text-3xl font-black tracking-tight text-red-950 dark:text-slate-100 md:text-4xl">
              Welcome, {vendorName}!
            </h1>

            <p className="mt-3 max-w-2xl leading-7 text-stone-700 dark:text-slate-300">
              Manage your menu, process customer orders and monitor
              your restaurant activity.
            </p>

            {/* STATISTICS CARDS */}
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
                  className="rounded-2xl border border-orange-200 bg-white/90 p-4 shadow-sm transition-colors dark:border-slate-700 dark:bg-slate-800"
                >
                  <p className="text-xs font-semibold text-stone-600 dark:text-slate-300">
                    {item.label}
                  </p>

                  <p className="mt-2 text-2xl font-black text-red-900 dark:text-orange-300">
                    {loading || ordersLoading ? "..." : item.value}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* NOTIFICATIONS */}
          {error && (
            <div
              role="alert"
              className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              {notice}
            </div>
          )}

          {/* MENU MANAGEMENT */}
          <section
            id="menu-items"
            className="mt-6 rounded-3xl border border-orange-100 bg-white p-6 shadow-sm transition-colors dark:border-slate-700 dark:bg-slate-900 md:p-8"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-bold uppercase tracking-widest text-orange-700 dark:text-orange-300">
                  Restaurant menu
                </p>

                <h2 className="mt-2 text-2xl font-black text-red-950 dark:text-slate-100">
                  My Menu Items
                </h2>

                <p className="mt-2 text-sm text-stone-500 dark:text-slate-400">
                  Add, edit and manage your restaurant's pizzas.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={loading || ordersLoading}
                  className="rounded-full border border-orange-200 px-4 py-3 text-sm font-bold text-red-800 transition hover:bg-orange-50 disabled:opacity-50 dark:border-slate-600 dark:text-orange-300 dark:hover:bg-slate-800"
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
                  className="rounded-full bg-red-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-900 dark:bg-orange-600 dark:hover:bg-orange-500 dark:hover:text-slate-950"
                >
                  + Add Pizza
                </button>
              </div>
            </div>

            {/* ADD / EDIT FORM */}
            {showForm && (
              <form
                id="menu-form"
                onSubmit={handleSubmit}
                className="mt-7 rounded-2xl border border-orange-200 bg-[#fffaf3] p-5 dark:border-slate-700 dark:bg-slate-800 md:p-7"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-xl font-black text-red-950 dark:text-slate-100">
                    {editingId ? "Edit Pizza" : "Add New Pizza"}
                  </h3>

                  <button
                    type="button"
                    onClick={resetForm}
                    disabled={saving}
                    className="text-sm font-semibold text-stone-500 hover:text-red-800 dark:text-slate-400 dark:hover:text-orange-300"
                  >
                    Cancel
                  </button>
                </div>

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="itemName"
                      className="mb-2 block text-sm font-semibold text-stone-700 dark:text-slate-200"
                    >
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
                      className="w-full rounded-xl border border-orange-200 bg-white px-4 py-3 text-stone-800 outline-none placeholder:text-stone-400 focus:border-red-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-orange-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="category"
                      className="mb-2 block text-sm font-semibold text-stone-700 dark:text-slate-200"
                    >
                      Category
                    </label>

                    <select
                      id="category"
                      value={form.category}
                      onChange={(e) => updateField("category", e.target.value)}
                      required
                      className="w-full rounded-xl border border-orange-200 bg-white px-4 py-3 text-stone-800 outline-none focus:border-red-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-orange-400"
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
                    <label
                      htmlFor="price"
                      className="mb-2 block text-sm font-semibold text-stone-700 dark:text-slate-200"
                    >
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
                      className="w-full rounded-xl border border-orange-200 bg-white px-4 py-3 text-stone-800 outline-none placeholder:text-stone-400 focus:border-red-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-orange-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="location"
                      className="mb-2 block text-sm font-semibold text-stone-700 dark:text-slate-200"
                    >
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
                      className="w-full rounded-xl border border-orange-200 bg-white px-4 py-3 text-stone-800 outline-none placeholder:text-stone-400 focus:border-red-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-orange-400"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="description"
                      className="mb-2 block text-sm font-semibold text-stone-700 dark:text-slate-200"
                    >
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
                      className="w-full resize-y rounded-xl border border-orange-200 bg-white px-4 py-3 text-stone-800 outline-none placeholder:text-stone-400 focus:border-red-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-orange-400"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="pizzaImage"
                      className="mb-2 block text-sm font-semibold text-stone-700 dark:text-slate-200"
                    >
                      Pizza Image
                    </label>

                    <input
                      id="pizzaImage"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageChange}
                      disabled={saving}
                      required={!editingId && !form.imageUrl}
                      className="w-full rounded-xl border border-orange-200 bg-white px-4 py-3 text-sm text-stone-700 outline-none file:mr-4 file:rounded-lg file:border-0 file:bg-orange-100 file:px-4 file:py-2 file:font-bold file:text-red-800 hover:file:bg-orange-200 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:file:bg-slate-700 dark:file:text-orange-300 dark:hover:file:bg-slate-600"
                    />

                    <p className="mt-2 text-xs text-stone-500 dark:text-slate-400">
                      JPG, PNG or WEBP. Maximum image size: 5MB.
                      Image is uploaded to ImgBB when you submit the pizza.
                    </p>

                    {imagePreview && (
                      <div className="mt-5 max-w-sm">
                        <p className="mb-2 text-sm font-semibold text-stone-700 dark:text-slate-200">
                          Image Preview
                        </p>

                        <div className="overflow-hidden rounded-2xl border border-orange-200 bg-white dark:border-slate-600 dark:bg-slate-900">
                          <img
                            src={imagePreview}
                            alt="Pizza preview"
                            className="h-56 w-full object-cover"
                          />
                        </div>

                        {selectedImage && (
                          <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                            New image selected. It will be uploaded on submit.
                          </p>
                        )}

                        {!selectedImage && form.imageUrl && (
                          <p className="mt-2 text-xs text-stone-500 dark:text-slate-400">
                            Existing image. Choose another file to replace it.
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="ingredients"
                      className="mb-2 block text-sm font-semibold text-stone-700 dark:text-slate-200"
                    >
                      Ingredients
                    </label>

                    <textarea
                      id="ingredients"
                      value={form.ingredients}
                      onChange={(e) => updateField("ingredients", e.target.value)}
                      placeholder={"Mozzarella\nTomato\nBasil"}
                      rows={4}
                      required
                      className="w-full resize-y rounded-xl border border-orange-200 bg-white px-4 py-3 text-stone-800 outline-none placeholder:text-stone-400 focus:border-red-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-orange-400"
                    />

                    <p className="mt-2 text-xs text-stone-500 dark:text-slate-400">
                      Enter each ingredient on a new line or separate them with commas.
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-red-800 px-6 py-3 font-bold text-white transition hover:bg-red-900 disabled:opacity-50 dark:bg-orange-600 dark:hover:bg-orange-500 dark:hover:text-slate-950"
                  >
                    {saving
                      ? selectedImage
                        ? "Uploading & Saving..."
                        : "Saving..."
                      : editingId
                        ? "Update Pizza"
                        : "Submit Pizza"}
                  </button>

                  <button
                    type="button"
                    onClick={resetForm}
                    disabled={saving}
                    className="rounded-xl border border-orange-200 px-6 py-3 font-semibold text-stone-700 transition hover:bg-orange-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* MENU LOADING */}
            {loading && (
              <div className="mt-7 rounded-2xl bg-[#fffaf3] px-5 py-12 text-center dark:bg-slate-800">
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-orange-200 border-t-red-800 dark:border-slate-600 dark:border-t-orange-400" />

                <p className="mt-4 text-sm text-stone-600 dark:text-slate-300">
                  Loading your menu...
                </p>
              </div>
            )}

            {/* EMPTY MENU */}
            {!loading && !error && menuItems.length === 0 && (
              <div className="mt-7 rounded-2xl border border-dashed border-orange-200 bg-[#fffaf3] px-5 py-12 text-center dark:border-slate-600 dark:bg-slate-800">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-100 text-2xl dark:bg-slate-700">
                  🍕
                </div>

                <h3 className="mt-4 text-lg font-bold text-red-950 dark:text-slate-100">
                  Your menu is empty
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-600 dark:text-slate-300">
                  Add your first pizza to start building your restaurant menu.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setShowForm(true);
                  }}
                  className="mt-5 rounded-xl bg-red-800 px-5 py-3 text-sm font-bold text-white hover:bg-red-900 dark:bg-orange-600 dark:hover:bg-orange-500 dark:hover:text-slate-950"
                >
                  Add Your First Pizza
                </button>
              </div>
            )}

            {/* MENU ITEMS */}
            {!loading && menuItems.length > 0 && (
              <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {menuItems.map((item) => (
                  <article
                    key={item._id}
                    className="flex flex-col rounded-2xl border border-orange-100 bg-white p-5 transition hover:border-orange-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-orange-500"
                  >
                    <div className="relative h-44 overflow-hidden rounded-xl bg-orange-100 dark:bg-slate-700">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.itemName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-5xl">
                          🍕
                        </div>
                      )}

                      <span
                        className={`absolute right-3 top-3 rounded-full px-3 py-1.5 text-xs font-bold ${getStatusClass(item.status)}`}
                      >
                        {formatStatus(item.status)}
                      </span>
                    </div>

                    <h3 className="mt-4 text-lg font-black text-red-950 dark:text-slate-100">
                      {item.itemName}
                    </h3>

                    <p className="mt-1 text-sm text-stone-500 dark:text-slate-400">
                      {item.category} · {item.location}
                    </p>

                    <p className="mt-3 line-clamp-3 text-sm leading-6 text-stone-600 dark:text-slate-300">
                      {item.description}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {item.ingredients.map((ingredient, index) => (
                        <span
                          key={`${ingredient}-${index}`}
                          className="rounded-full bg-orange-50 px-3 py-1 text-xs text-stone-600 dark:bg-slate-700 dark:text-slate-300"
                        >
                          {ingredient}
                        </span>
                      ))}
                    </div>

                    {/* CUSTOMER AVAILABILITY */}
                    {item.status === "approved" && (
                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-stone-50 p-3 dark:bg-slate-900">
                        <div>
                          <p className="text-sm font-bold text-stone-800 dark:text-slate-100">
                            Customer Availability
                          </p>

                          <p
                            className={`mt-1 text-xs font-semibold ${
                              item.isAvailable === false
                                ? "text-red-600 dark:text-red-300"
                                : "text-emerald-700 dark:text-emerald-300"
                            }`}
                          >
                            {item.isAvailable === false
                              ? "Currently unavailable"
                              : "Available to customers"}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleAvailabilityToggle(item)}
                          disabled={availabilityUpdatingId === item._id}
                          className={`rounded-lg px-3 py-2 text-xs font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                            item.isAvailable === false
                              ? "bg-emerald-700 hover:bg-emerald-800"
                              : "bg-red-700 hover:bg-red-800"
                          }`}
                        >
                          {availabilityUpdatingId === item._id
                            ? "Updating..."
                            : item.isAvailable === false
                              ? "Make Available"
                              : "Mark Unavailable"}
                        </button>
                      </div>
                    )}

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-orange-100 pt-5 dark:border-slate-700">
                      <p className="text-xl font-black text-red-900 dark:text-orange-300">
                        {formatCurrency(item.price)}
                      </p>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(item)}
                          className="rounded-lg border border-orange-200 px-3 py-2 text-xs font-bold text-red-800 hover:bg-orange-50 dark:border-slate-600 dark:text-orange-300 dark:hover:bg-slate-700"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleDelete(item)}
                          disabled={deletingId === item._id}
                          className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/50"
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
            className="mt-6 rounded-3xl border border-orange-100 bg-white p-6 shadow-sm transition-colors dark:border-slate-700 dark:bg-slate-900 md:p-8"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-bold uppercase tracking-widest text-orange-700 dark:text-orange-300">
                  Order management
                </p>

                <h2 className="mt-2 text-2xl font-black text-red-950 dark:text-slate-100">
                  Customer Orders
                </h2>

                <p className="mt-2 text-sm text-stone-500 dark:text-slate-400">
                  View orders containing your restaurant's pizzas and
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
                className="rounded-full border border-orange-200 px-5 py-3 text-sm font-bold text-red-800 hover:bg-orange-50 disabled:opacity-50 dark:border-slate-600 dark:text-orange-300 dark:hover:bg-slate-800"
              >
                {ordersLoading ? "Loading..." : "Refresh Orders"}
              </button>
            </div>

            {/* ORDERS LOADING */}
            {ordersLoading && (
              <div className="mt-7 rounded-2xl bg-[#fffaf3] px-5 py-12 text-center dark:bg-slate-800">
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-orange-200 border-t-red-800 dark:border-slate-600 dark:border-t-orange-400" />

                <p className="mt-4 text-sm text-stone-600 dark:text-slate-300">
                  Loading customer orders...
                </p>
              </div>
            )}

            {/* EMPTY ORDERS */}
            {!ordersLoading && orders.length === 0 && (
              <div className="mt-7 rounded-2xl border border-dashed border-orange-200 bg-[#fffaf3] px-5 py-12 text-center dark:border-slate-600 dark:bg-slate-800">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-100 text-2xl dark:bg-slate-700">
                  📦
                </div>

                <h3 className="mt-4 text-lg font-bold text-red-950 dark:text-slate-100">
                  No customer orders yet
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-600 dark:text-slate-300">
                  Orders containing your approved pizzas will appear
                  here when customers place them.
                </p>
              </div>
            )}

            {/* VENDOR ORDERS */}
            {!ordersLoading && orders.length > 0 && (
              <div className="mt-7 space-y-5">
                {orders.map((order) => (
                  <article
                    key={order._id}
                    className="rounded-2xl border border-orange-100 bg-white p-5 transition hover:border-orange-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-orange-500"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-widest text-stone-500 dark:text-slate-400">
                          Order Number
                        </p>

                        <h3 className="mt-1 text-lg font-black text-red-950 dark:text-slate-100">
                          {order.orderNumber}
                        </h3>

                        <p className="mt-1 text-xs text-stone-500 dark:text-slate-400">
                          {formatDate(order.createdAt)}
                        </p>

                        {order.status && (
                          <span
                            className={`mt-3 inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${getStatusClass(order.status)}`}
                          >
                            Order: {formatStatus(order.status)}
                          </span>
                        )}
                      </div>

                      <div className="rounded-xl bg-[#fff4e5] px-4 py-3 dark:bg-slate-700">
                        <p className="text-xs text-stone-600 dark:text-slate-300">
                          Your Order Subtotal
                        </p>

                        <p className="mt-1 text-xl font-black text-red-900 dark:text-orange-300">
                          {formatCurrency(order.vendorSubtotal)}
                        </p>
                      </div>
                    </div>

                    {/* DELIVERY DETAILS */}
                    <div className="mt-5 grid gap-3 rounded-xl bg-[#fffaf3] p-4 dark:bg-slate-900">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                          Delivery Date
                        </p>

                        <p className="mt-1 text-sm font-semibold text-red-900 dark:text-orange-300">
                          {formatDeliveryDate(order.deliveryDate)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                          Contact Phone
                        </p>

                        <p className="mt-1 text-sm font-semibold text-stone-800 dark:text-slate-200">
                          {order.contactPhone || "Not provided"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                          Delivery Address
                        </p>

                        <p className="mt-1 text-sm font-semibold text-stone-800 dark:text-slate-200">
                          {order.deliveryAddress || "Not provided"}
                        </p>
                      </div>
                    </div>

                    {/* VENDOR ORDER ITEMS */}
                    <div className="mt-5">
                      <h4 className="text-sm font-bold text-red-950 dark:text-slate-100">
                        Your Pizza Items
                      </h4>

                      <div className="mt-3 space-y-4">
                        {order.items.map((item, index) => {
                          const itemKey = `${order._id}:${item.menuItemId}`;

                          const orderStatus = String(
                            order.status || ""
                          ).toLowerCase();

                          const isOrderTerminal =
                            isTerminalOrderStatus(orderStatus);

                          const currentStatus = isOrderTerminal
                            ? orderStatus
                            : getCurrentVendorStatus(item.vendorStatus);

                          const allowedStatuses = isOrderTerminal
                            ? []
                            : getNextVendorStatuses(currentStatus);

                          const isTerminal =
                            isOrderTerminal ||
                            allowedStatuses.length === 0;

                          return (
                            <div
                              key={`${item.menuItemId}-${index}`}
                              className="rounded-xl border border-orange-100 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <h5 className="font-bold text-stone-800 dark:text-slate-100">
                                    {item.itemName}
                                  </h5>

                                  <p className="mt-1 text-sm text-stone-500 dark:text-slate-400">
                                    {item.quantity} ×{" "}
                                    {formatCurrency(item.unitPrice)}
                                  </p>
                                </div>

                                <p className="font-bold text-red-900 dark:text-orange-300">
                                  {formatCurrency(item.lineTotal)}
                                </p>
                              </div>

                              <div className="mt-4 border-t border-orange-100 pt-4 dark:border-slate-700">
                                <label
                                  htmlFor={`vendor-status-${itemKey}`}
                                  className="mb-2 block text-xs font-bold uppercase tracking-widest text-stone-500 dark:text-slate-400"
                                >
                                  Pizza Order Status
                                </label>

                                <select
                                  id={`vendor-status-${itemKey}`}
                                  value={currentStatus}
                                  disabled={
                                    updatingItemKey === itemKey ||
                                    isTerminal
                                  }
                                  onChange={(event) =>
                                    void updateVendorOrderStatus(
                                      order,
                                      item,
                                      event.target.value
                                    )
                                  }
                                  className="w-full rounded-xl border border-orange-200 bg-white px-4 py-3 text-sm font-semibold text-stone-700 outline-none focus:border-red-700 disabled:cursor-not-allowed disabled:bg-stone-100 disabled:opacity-70 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-orange-400 dark:disabled:bg-slate-700 sm:max-w-xs"
                                >
                                  <option value={currentStatus}>
                                    {formatStatus(currentStatus)}
                                  </option>

                                  {allowedStatuses.map((status) => (
                                    <option key={status} value={status}>
                                      {currentStatus === "pending" &&
                                      status === "cancelled"
                                        ? "Reject Order"
                                        : currentStatus === "pending" &&
                                            status === "confirmed"
                                          ? "Accept Order"
                                          : formatStatus(status)}
                                    </option>
                                  ))}
                                </select>

                                {updatingItemKey === itemKey && (
                                  <p className="mt-2 text-xs font-medium text-orange-700 dark:text-orange-300">
                                    Updating status...
                                  </p>
                                )}

                                {updatingItemKey !== itemKey && (
                                  <div className="mt-3 flex flex-wrap items-center gap-2">
                                    <span
                                      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${getStatusClass(currentStatus)}`}
                                    >
                                      {formatStatus(currentStatus)}
                                    </span>

                                    {currentStatus === "pending" && !isTerminal && (
                                      <span className="text-xs text-stone-500 dark:text-slate-400">
                                        Accept or reject this order once.
                                      </span>
                                    )}

                                    {isTerminal && (
                                      <span className="text-xs font-medium text-stone-500 dark:text-slate-400">
                                        This order is completed or cancelled and locked.
                                      </span>
                                    )}
                                  </div>
                                )}

                                {!isTerminal &&
                                  currentStatus !== "pending" &&
                                  updatingItemKey !== itemKey && (
                                    <p className="mt-2 text-xs text-stone-500 dark:text-slate-400">
                                      Only the next permitted status is available.
                                    </p>
                                  )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {order.notes && (
                      <div className="mt-4 rounded-xl bg-orange-50 p-4 dark:bg-slate-900">
                        <p className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                          Customer Notes
                        </p>

                        <p className="mt-2 text-sm text-stone-700 dark:text-slate-200">
                          {order.notes}
                        </p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* PREMIUM SUBSCRIPTION */}
          <section
            id="subscription"
            className="mt-6 overflow-hidden rounded-3xl border border-orange-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="bg-gradient-to-r from-red-950 to-red-800 p-6 text-white md:p-8">
              <p className="text-sm font-bold uppercase tracking-widest text-orange-200">
                Grow your restaurant
              </p>

              <h2 className="mt-2 text-2xl font-black md:text-3xl">
                PizzaHub Premium
              </h2>

              <p className="mt-3 max-w-xl text-sm leading-6 text-red-100">
                Unlock premium restaurant features and take your
                business to the next level.
              </p>
            </div>

            <div className="p-6 md:p-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-stone-500 dark:text-slate-400">
                    Premium monthly plan
                  </p>

                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-4xl font-black text-red-950 dark:text-slate-100">
                      $9.99
                    </span>

                    <span className="text-sm text-stone-500 dark:text-slate-400">
                      / month
                    </span>
                  </div>
                </div>

                <span className="rounded-full bg-orange-100 px-4 py-2 text-sm font-bold text-orange-800 dark:bg-orange-900/40 dark:text-orange-300">
                  Premium Plan
                </span>
              </div>

              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                {[
                  "Premium restaurant visibility",
                  "Advanced restaurant analytics",
                  "Priority listing opportunities",
                  "Premium vendor badge",
                ].map((feature) => (
                  <div
                    key={feature}
                    className="flex items-center gap-3 rounded-xl bg-[#fffaf3] p-4 dark:bg-slate-800"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                      ✓
                    </span>

                    <span className="text-sm font-semibold text-stone-700 dark:text-slate-200">
                      {feature}
                    </span>
                  </div>
                ))}
              </div>

              {/* SUBSCRIPTION STATUS */}
              <div className="mt-7 rounded-2xl border border-orange-200 bg-[#fffaf3] p-5 dark:border-slate-700 dark:bg-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-bold text-red-950 dark:text-slate-100">
                    Subscription Status
                  </h3>

                  <button
                    type="button"
                    onClick={handleRefreshSubscription}
                    disabled={subscriptionLoading}
                    className="rounded-full border border-orange-200 px-4 py-2 text-xs font-bold text-red-800 hover:bg-orange-100 disabled:opacity-50 dark:border-slate-600 dark:text-orange-300 dark:hover:bg-slate-700"
                  >
                    {subscriptionLoading ? "Checking..." : "Refresh Status"}
                  </button>
                </div>

                {subscriptionLoading ? (
                  <p className="mt-4 text-sm text-stone-500 dark:text-slate-400">
                    Checking your subscription...
                  </p>
                ) : (
                  <div className="mt-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`rounded-full px-4 py-2 text-sm font-bold ${
                          isPremium
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                            : "bg-stone-100 text-stone-700 dark:bg-slate-700 dark:text-slate-200"
                        }`}
                      >
                        {isPremium
                          ? "Premium Active"
                          : subscription?.status
                            ? formatStatus(subscription.status)
                            : "Free Plan"}
                      </span>

                      {isPremium && (
                        <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                          Your Premium subscription is active.
                        </span>
                      )}
                    </div>

                    {subscription?.currentPeriodEnd && (
                      <p className="mt-3 text-sm text-stone-600 dark:text-slate-300">
                        Current period ends:{" "}
                        <span className="font-semibold text-stone-800 dark:text-slate-100">
                          {formatSubscriptionDate(
                            subscription.currentPeriodEnd
                          )}
                        </span>
                      </p>
                    )}
                  </div>
                )}

                {subscriptionError && (
                  <div
                    role="alert"
                    className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
                  >
                    {subscriptionError}
                  </div>
                )}

                {!isPremium && (
                  <div className="mt-6 border-t border-orange-200 pt-5 dark:border-slate-700">
                    <h4 className="font-bold text-red-950 dark:text-slate-100">
                      Upgrade to Premium
                    </h4>

                    <p className="mt-2 text-sm leading-6 text-stone-600 dark:text-slate-300">
                      Your Premium status will only activate after
                      the server verifies the subscription with Stripe.
                    </p>

                    <button
                      type="button"
                      onClick={() => void handleSubscribe()}
                      disabled={checkoutLoading || subscriptionLoading}
                      className="mt-5 w-full rounded-xl bg-red-800 px-6 py-3 font-bold text-white transition hover:bg-red-900 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-orange-600 dark:hover:bg-orange-500 dark:hover:text-slate-950 sm:w-auto"
                    >
                      {checkoutLoading
                        ? "Preparing Checkout..."
                        : "Subscribe for $9.99 / Month"}
                    </button>
                  </div>
                )}

                {isPremium && (
                  <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/40">
                    <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                      Premium features are enabled for your account.
                    </p>

                    {subscription?.cancelAtPeriodEnd ? (
                      <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
                        Cancellation scheduled: Premium remains active
                        until{" "}
                        {subscription.currentPeriodEnd
                          ? formatSubscriptionDate(
                              subscription.currentPeriodEnd
                            )
                          : "the end of the current billing period"}
                        , then your plan returns to Free.
                      </p>
                    ) : showCancelConfirm ? (
                      <div className="mt-4 rounded-lg border border-red-200 bg-white p-4 dark:border-red-900/60 dark:bg-slate-900">
                        <p className="text-sm font-semibold text-red-900 dark:text-red-300">
                          Cancel Premium subscription?
                        </p>
                        <p className="mt-1 text-sm leading-6 text-stone-600 dark:text-slate-300">
                          Your Premium access will continue until{" "}
                          {subscription?.currentPeriodEnd
                            ? formatSubscriptionDate(
                                subscription.currentPeriodEnd
                              )
                            : "the end of the current billing period"}
                          . You will not be charged again, and no refund
                          is issued for the current period.
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void handleCancelSubscription()
                            }
                            disabled={cancellingSubscription}
                            className="rounded-lg bg-red-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {cancellingSubscription
                              ? "Scheduling..."
                              : "Confirm Cancellation"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowCancelConfirm(false)}
                            disabled={cancellingSubscription}
                            className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-bold text-stone-700 transition hover:bg-stone-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            Keep Premium
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowCancelConfirm(true)}
                        disabled={cancellingSubscription}
                        className="mt-3 rounded-lg border border-red-300 px-4 py-2 text-sm font-bold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950/40"
                      >
                        Cancel Subscription
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
