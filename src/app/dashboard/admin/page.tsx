
"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";

import API_URL from "../../../lib/api";
import { authClient } from "../../../lib/auth-client";

// =====================================================
// TYPES
// =====================================================

type OrderItem = {
  itemName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

type Order = {
  _id: string;
  orderNumber: string;
  customerId: string;
  items: OrderItem[];
  subtotal: number;
  total: number;
  status: string;
  paymentStatus?: string;
  paymentMethod?: string;
  deliveryDate?: string;
  deliveryAddress?: string;
  contactPhone?: string;
  createdAt: string;
};

type MenuReviewItem = {
  _id: string;
  vendorId: string;
  itemName: string;
  category: string;
  price: number;
  location: string;
  description: string;
  ingredients: string[];
  status: string;
  createdAt?: string;
};

type AdminUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  createdAt: string | null;
};

type UserRole = "customer" | "vendor";

type OrdersResponse = {
  success: boolean;
  message?: string;
  orders?: Order[];
  pagination?: {
    page: number;
    limit: number;
    totalOrders: number;
    totalPages: number;
  };
};

type MenuResponse = {
  success: boolean;
  message?: string;
  total?: number;
  menuItems?: MenuReviewItem[];
};

type UsersResponse = {
  success: boolean;
  message?: string;
  count?: number;
  users?: AdminUser[];
};

type RoleUpdateResponse = {
  success: boolean;
  message?: string;
  user?: AdminUser;
};

type Transaction = {
  id: string;
  vendorId: string;
  vendorName: string;
  vendorEmail: string;
  plan: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string | null;
};

type TransactionsResponse = {
  success: boolean;
  message?: string;
  count?: number;
  transactions?: Transaction[];
};

// =====================================================
// CONSTANTS
// =====================================================

const ORDER_STATUSES = [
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
  { label: "Manage users", href: "#users" },
  { label: "Orders", href: "#orders" },
  { label: "Menu review", href: "#menu-items" },
  { label: "Transactions", href: "#transactions" },
  { label: "Analytics", href: "#analytics" },
];

// =====================================================
// HELPERS
// =====================================================

function formatCurrency(amount: number) {
  return `$${Number(amount || 0).toFixed(2)}`;
}

function formatDate(value?: string | null) {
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

function formatStatus(status: string) {
  return status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function getStatusClass(status: string) {
  switch (status.toLowerCase()) {
    case "delivered":
    case "approved":
    case "active":
    case "trialing":
    case "paid":
    case "succeeded":
    case "no_payment_required":
      return "bg-emerald-100 text-emerald-800";

    case "cancelled":
    case "rejected":
    case "failed":
    case "expired":
    case "unpaid":
      return "bg-red-100 text-red-800";

    case "pending":
    case "incomplete":
      return "bg-amber-100 text-amber-800";

    case "preparing":
      return "bg-orange-100 text-orange-800";

    case "confirmed":
    case "ready_for_pickup":
      return "bg-blue-100 text-blue-800";

    case "out_for_delivery":
      return "bg-indigo-100 text-indigo-800";

    case "admin":
      return "bg-purple-100 text-purple-800";

    case "vendor":
      return "bg-blue-100 text-blue-800";

    case "customer":
      return "bg-orange-100 text-orange-800";

    default:
      return "bg-stone-100 text-stone-700";
  }
}

// =====================================================
// JWT SUBJECT HELPER
// =====================================================

function getAdminJwtSubject(token: string): string | null {
  try {
    const payloadPart = token.split(".")[1];

    if (!payloadPart) {
      return null;
    }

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

// =====================================================
// ADMIN AUTHENTICATION TOKEN
// =====================================================

async function getAdminToken(): Promise<string> {
  // Step 1: Get the current session.
  const sessionResult = await authClient.getSession();

  if (
    sessionResult.error ||
    !sessionResult.data?.user
  ) {
    throw new Error(
      "Your session could not be verified. Please log in again."
    );
  }

  const sessionUser = sessionResult.data.user;

  // Step 2: Check the current account role.
  const role = (
    sessionUser as typeof sessionUser & {
      role?: string;
    }
  ).role;

  if (role !== "admin") {
    throw new Error(
      "Admin access required. Your current account is not an Admin."
    );
  }

  // Step 3: Get JWT from Better Auth.
  const { data, error } = await authClient.token();

  if (error || !data?.token) {
    throw new Error(
      "Unable to retrieve authentication token."
    );
  }

  // Step 4: Compare JWT subject with session user ID.
  const tokenSubject = getAdminJwtSubject(data.token);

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

// =====================================================
// BAR CHART COMPONENT
// =====================================================

type ChartBarProps = {
  label: string;
  value: number;
  maximum: number;
  colorClass: string;
};

function ChartBar({
  label,
  value,
  maximum,
  colorClass,
}: ChartBarProps) {
  const percentage =
    maximum > 0 ? (value / maximum) * 100 : 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-stone-600">
          {label}
        </span>

        <span className="font-black tabular-nums text-stone-900">
          {value}
        </span>
      </div>

      <div
        className="h-3 overflow-hidden rounded-full bg-stone-100"
        role="progressbar"
        aria-label={`${label}: ${value}`}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={maximum}
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ${colorClass}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

// =====================================================
// DASHBOARD COMPONENT
// =====================================================

export default function AdminDashboard() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [pendingMenuItems, setPendingMenuItems] = useState<
    MenuReviewItem[]
  >([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [adminName, setAdminName] = useState("Administrator");

  const [loading, setLoading] = useState(true);
  const [transactionsLoading, setTransactionsLoading] =
    useState(true);

  const [transactionsError, setTransactionsError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [linkingGoogle, setLinkingGoogle] = useState(false);

  const [updatingOrderId, setUpdatingOrderId] = useState<
    string | null
  >(null);

  const [reviewingMenuId, setReviewingMenuId] = useState<
    string | null
  >(null);

  const [roleDrafts, setRoleDrafts] = useState<
    Record<string, UserRole>
  >({});

  const [updatingRoleUserId, setUpdatingRoleUserId] =
    useState<string | null>(null);

  const [filter, setFilter] = useState("all");
  const [userFilter, setUserFilter] = useState("all");

  // =====================================================
  // LOAD ALL ADMIN ORDERS, WITH PAGINATION
  // =====================================================

  const loadDashboard = useCallback(async () => {
    try {
      const sessionResult = await authClient.getSession();

      if (
        sessionResult.error ||
        !sessionResult.data?.user
      ) {
        router.replace("/login");
        return;
      }

      const sessionUser = sessionResult.data.user as {
        id: string;
        name?: string;
        email?: string;
        role?: string;
      };

      if (sessionUser.role !== "admin") {
        router.replace("/");
        return;
      }

      setAdminName(
        sessionUser.name ||
          sessionUser.email ||
          "Administrator"
      );

      const token = await getAdminToken();

      const ordersUrl = (page: number) =>
        `${API_URL}/api/orders/admin/all?page=${page}&limit=50`;

      const [
        ordersResponse,
        menuResponse,
        usersResponse,
      ] = await Promise.all([
        fetch(ordersUrl(1), {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }),

        fetch(`${API_URL}/api/admin/menu/pending`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }),

        fetch(`${API_URL}/api/users/admin/all`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }),
      ]);

      const ordersResult: OrdersResponse =
        await ordersResponse.json();

      const menuResult: MenuResponse =
        await menuResponse.json();

      const usersResult: UsersResponse =
        await usersResponse.json();

      if (
        ordersResponse.status === 403 ||
        menuResponse.status === 403 ||
        usersResponse.status === 403
      ) {
        throw new Error(
          "Admin access required. Please verify your account role."
        );
      }

      if (!ordersResponse.ok || !ordersResult.success) {
        throw new Error(
          ordersResult.message || "Failed to load orders."
        );
      }

      if (!menuResponse.ok || !menuResult.success) {
        throw new Error(
          menuResult.message || "Failed to load menu submissions."
        );
      }

      if (!usersResponse.ok || !usersResult.success) {
        throw new Error(
          usersResult.message || "Failed to load users."
        );
      }

      // Fetch all remaining order pages if necessary.
      const totalPages =
        ordersResult.pagination?.totalPages || 1;

      let allOrders = ordersResult.orders || [];

      if (totalPages > 1) {
        const remainingResponses = await Promise.all(
          Array.from({ length: totalPages - 1 }, (_, index) =>
            fetch(ordersUrl(index + 2), {
              method: "GET",
              headers: {
                Authorization: `Bearer ${token}`,
              },
              cache: "no-store",
            })
          )
        );

        const remainingResults = await Promise.all(
          remainingResponses.map(async (response) => {
            const result: OrdersResponse =
              await response.json();

            if (!response.ok || !result.success) {
              throw new Error(
                result.message ||
                  "Failed to load additional orders."
              );
            }

            return result.orders || [];
          })
        );

        allOrders = [
          ...allOrders,
          ...remainingResults.flat(),
        ];
      }

      const loadedUsers = usersResult.users || [];

      setOrders(allOrders);
      setPendingMenuItems(menuResult.menuItems || []);
      setUsers(loadedUsers);

      const nextRoleDrafts: Record<string, UserRole> = {};

      loadedUsers.forEach((account) => {
        if (
          account.role === "customer" ||
          account.role === "vendor"
        ) {
          nextRoleDrafts[account.id] = account.role;
        }
      });

      setRoleDrafts(nextRoleDrafts);
      setError("");
    } catch (err) {
      console.error("Admin dashboard error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load Admin Dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  // =====================================================
  // LOAD ADMIN TRANSACTIONS
  // =====================================================

  const loadTransactions = useCallback(async () => {
    try {
      setTransactionsError("");

      const token = await getAdminToken();

      const response = await fetch(
        `${API_URL}/api/users/admin/transactions`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      const result: TransactionsResponse =
        await response.json();

      if (response.status === 403) {
        throw new Error(
          "Admin access required to view transactions."
        );
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            "Failed to load subscription transactions."
        );
      }

      setTransactions(result.transactions || []);
    } catch (err) {
      console.error("Admin transactions error:", err);

      setTransactionsError(
        err instanceof Error
          ? err.message
          : "Unable to load transactions."
      );
    } finally {
      setTransactionsLoading(false);
    }
  }, []);

  // =====================================================
  // INITIAL DATA LOADING
  // =====================================================

  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (!active) return;

      void loadDashboard();
      void loadTransactions();
    });

    return () => {
      active = false;
    };
  }, [loadDashboard, loadTransactions]);

  // =====================================================
  // REFRESH DASHBOARD
  // =====================================================

  const handleRefresh = () => {
    setLoading(true);
    setTransactionsLoading(true);

    setError("");
    setNotice("");
    setTransactionsError("");

    void loadDashboard();
    void loadTransactions();
  };

  const handleRefreshTransactions = () => {
    setTransactionsLoading(true);
    void loadTransactions();
  };

  // =====================================================
  // GOOGLE ACCOUNT LINKING
  // =====================================================

  const handleGoogleLink = async () => {
    if (linkingGoogle) return;

    try {
      setLinkingGoogle(true);
      setError("");
      setNotice("");

      const result = await authClient.linkSocial({
        provider: "google",
        callbackURL: "/dashboard/admin",
      });

      if (result.error) {
        throw new Error(
          result.error.message ||
            "Unable to start Google account linking."
        );
      }

      setNotice(
        "Google account connection started. Complete the Google sign-in and return to the Admin Dashboard."
      );
    } catch (err) {
      console.error("Google account linking error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect the Google account."
      );

      setLinkingGoogle(false);
    }
  };

  // =====================================================
  // UPDATE CUSTOMER ORDER STATUS
  // =====================================================

  const updateOrderStatus = async (
    orderId: string,
    newStatus: string
  ) => {
    if (!ORDER_STATUSES.includes(newStatus)) {
      return;
    }

    try {
      setUpdatingOrderId(orderId);
      setError("");
      setNotice("");

      const token = await getAdminToken();

      const response = await fetch(
        `${API_URL}/api/orders/admin/${orderId}/status`,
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
        throw new Error(
          "You are not authorized to update this order."
        );
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to update order status."
        );
      }

      setOrders((previousOrders) =>
        previousOrders.map((order) =>
          order._id === orderId
            ? {
                ...order,
                status: result.order?.status || newStatus,
              }
            : order
        )
      );

      setNotice(
        `Order ${
          result.order?.orderNumber || ""
        } status updated successfully.`
      );
    } catch (err) {
      console.error("Order status update error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to update order."
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // =====================================================
  // APPROVE OR REJECT MENU ITEM
  // =====================================================

  const reviewMenuItem = async (
    item: MenuReviewItem,
    status: "approved" | "rejected"
  ) => {
    if (reviewingMenuId) return;

    if (
      status === "rejected" &&
      !window.confirm(
        `Are you sure you want to reject "${item.itemName}"?`
      )
    ) {
      return;
    }

    try {
      setReviewingMenuId(item._id);
      setError("");
      setNotice("");

      const token = await getAdminToken();

      const response = await fetch(
        `${API_URL}/api/admin/menu/${item._id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        }
      );

      const result = await response.json();

      if (response.status === 403) {
        throw new Error("Admin authorization required.");
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to review menu item."
        );
      }

      setPendingMenuItems((previousItems) =>
        previousItems.filter(
          (menuItem) => menuItem._id !== item._id
        )
      );

      setNotice(
        status === "approved"
          ? `${item.itemName} approved successfully.`
          : `${item.itemName} rejected successfully.`
      );
    } catch (err) {
      console.error("Menu review error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to review menu item."
      );
    } finally {
      setReviewingMenuId(null);
    }
  };

  // =====================================================
  // UPDATE CUSTOMER / VENDOR ROLE
  // =====================================================

  const updateUserRole = async (user: AdminUser) => {
    const newRole = roleDrafts[user.id];

    if (
      newRole !== "customer" &&
      newRole !== "vendor"
    ) {
      setError("Please select a valid user role.");
      return;
    }

    if (user.role === "admin") {
      setError("Admin accounts cannot be changed.");
      return;
    }

    if (user.role === newRole) {
      setNotice("No role change is needed.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to change ${user.email} from ${formatStatus(
        user.role
      )} to ${formatStatus(newRole)}?`
    );

    if (!confirmed) return;

    try {
      setUpdatingRoleUserId(user.id);
      setError("");
      setNotice("");

      const token = await getAdminToken();

      const response = await fetch(
        `${API_URL}/api/users/admin/${encodeURIComponent(
          user.id
        )}/role`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            role: newRole,
          }),
        }
      );

      const result: RoleUpdateResponse =
        await response.json();

      if (response.status === 403) {
        throw new Error(
          "You are not authorized to change user roles."
        );
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to update user role."
        );
      }

      const updatedUser = result.user;

      setUsers((previousUsers) =>
        previousUsers.map((account) =>
          account.id === user.id
            ? updatedUser || { ...account, role: newRole }
            : account
        )
      );

      setRoleDrafts((previousDrafts) => ({
        ...previousDrafts,
        [user.id]: newRole,
      }));

      setNotice(
        `${user.email} is now a ${formatStatus(newRole)}.`
      );
    } catch (err) {
      console.error("User role update error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to change user role."
      );
    } finally {
      setUpdatingRoleUserId(null);
    }
  };

  // =====================================================
  // DASHBOARD STATISTICS
  // =====================================================

  const statistics = useMemo(() => {
    const customers = users.filter(
      (user) => user.role === "customer"
    ).length;

    const vendors = users.filter(
      (user) => user.role === "vendor"
    ).length;

    const admins = users.filter(
      (user) => user.role === "admin"
    ).length;

    const statusCounts = {
      pending: 0,
      confirmed: 0,
      preparing: 0,
      ready_for_pickup: 0,
      out_for_delivery: 0,
      delivered: 0,
      cancelled: 0,
    };

    orders.forEach((order) => {
      if (
        Object.prototype.hasOwnProperty.call(
          statusCounts,
          order.status
        )
      ) {
        statusCounts[
          order.status as keyof typeof statusCounts
        ] += 1;
      }
    });

    return {
      total: orders.length,
      pending: statusCounts.pending,
      confirmed: statusCounts.confirmed,
      preparing: statusCounts.preparing,
      readyForPickup: statusCounts.ready_for_pickup,
      outForDelivery: statusCounts.out_for_delivery,
      delivered: statusCounts.delivered,
      cancelled: statusCounts.cancelled,

      totalUsers: users.length,
      customers,
      vendors,
      admins,

      pendingMenu: pendingMenuItems.length,
    };
  }, [orders, users, pendingMenuItems]);

  // =====================================================
  // FILTER ORDERS
  // =====================================================

  const filteredOrders = useMemo(() => {
    if (filter === "all") {
      return orders;
    }

    return orders.filter(
      (order) => order.status === filter
    );
  }, [orders, filter]);

  // =====================================================
  // FILTER USERS
  // =====================================================

  const filteredUsers = useMemo(() => {
    if (userFilter === "all") {
      return users;
    }

    return users.filter(
      (user) => user.role === userFilter
    );
  }, [users, userFilter]);

  // =====================================================
  // CHART DATA
  // =====================================================

  const orderChartData = useMemo(
    () => [
      {
        label: "Pending",
        value: statistics.pending,
        color: "bg-amber-500",
      },
      {
        label: "Confirmed",
        value: statistics.confirmed,
        color: "bg-blue-500",
      },
      {
        label: "Preparing",
        value: statistics.preparing,
        color: "bg-orange-500",
      },
      {
        label: "Ready for pickup",
        value: statistics.readyForPickup,
        color: "bg-indigo-500",
      },
      {
        label: "Out for delivery",
        value: statistics.outForDelivery,
        color: "bg-sky-500",
      },
      {
        label: "Delivered",
        value: statistics.delivered,
        color: "bg-emerald-500",
      },
      {
        label: "Cancelled",
        value: statistics.cancelled,
        color: "bg-red-500",
      },
    ],
    [statistics]
  );

  const userChartData = useMemo(
    () => [
      {
        label: "Customers",
        value: statistics.customers,
        color: "bg-orange-500",
      },
      {
        label: "Vendors",
        value: statistics.vendors,
        color: "bg-blue-500",
      },
      {
        label: "Admins",
        value: statistics.admins,
        color: "bg-purple-500",
      },
    ],
    [statistics]
  );

  const maxOrderCount = Math.max(
    1,
    ...orderChartData.map((item) => item.value)
  );

  const maxUserCount = Math.max(
    1,
    ...userChartData.map((item) => item.value)
  );

  // =====================================================
  // RENDER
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
            Administration workspace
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
              Public menu
            </p>

            <p className="mt-1 text-sm leading-6 text-stone-600">
              See the approved items available to customers.
            </p>

            <Link
              href="/menu"
              className="mt-4 inline-flex text-sm font-bold text-red-800 underline underline-offset-4"
            >
              Browse menu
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
              Administration workspace
            </p>

            <h1 className="mt-3 text-3xl font-black tracking-tight text-red-950 md:text-4xl">
              Welcome, {adminName}!
            </h1>

            <p className="mt-3 max-w-2xl leading-7 text-stone-700">
              Manage platform activity, review orders, and approve
              vendor menu submissions.
            </p>

            {/* GOOGLE ACCOUNT LINKING */}
            <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-orange-200 bg-white/80 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-2xl">
                <h2 className="font-bold text-red-950">
                  Connect Google Sign-In
                </h2>

                <p className="mt-1 text-sm leading-6 text-stone-600">
                  Connect the Google account associated with this
                  Admin account.
                </p>
              </div>

              <button
                type="button"
                onClick={() => void handleGoogleLink()}
                disabled={linkingGoogle || loading}
                className="shrink-0 rounded-xl bg-red-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {linkingGoogle
                  ? "Connecting..."
                  : "Connect Google Account"}
              </button>
            </div>

            {/* OVERVIEW CARDS */}
            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {[
                {
                  label: "All Orders",
                  value: statistics.total,
                },
                {
                  label: "Pending Orders",
                  value: statistics.pending,
                },
                {
                  label: "Confirmed",
                  value: statistics.confirmed,
                },
                {
                  label: "Preparing",
                  value: statistics.preparing,
                },
                {
                  label: "Delivered",
                  value: statistics.delivered,
                },
                {
                  label: "Cancelled",
                  value: statistics.cancelled,
                },
                {
                  label: "Pending Menu",
                  value: statistics.pendingMenu,
                },
                {
                  label: "Total Users",
                  value: statistics.totalUsers,
                },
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

          {/* ERROR AND SUCCESS NOTIFICATIONS */}
          {error && (
            <div
              role="alert"
              className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
            >
              <strong>Error:</strong> {error}
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-800"
            >
              {notice}
            </div>
          )}

          {/* ANALYTICS AND CHARTS */}
          <section
            id="analytics"
            className="mt-6"
          >
            <div className="mb-5">
              <p className="text-sm font-bold uppercase tracking-widest text-orange-700">
                Platform insights
              </p>

              <h2 className="mt-2 text-2xl font-black text-red-950">
                Dashboard Analytics
              </h2>

              <p className="mt-2 text-sm text-stone-500">
                Distribution of loaded orders and registered user roles.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">

              {/* ORDER STATUS CHART */}
              <div className="rounded-3xl border border-orange-100 bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black text-red-950">
                      Order Status Distribution
                    </h3>

                    <p className="mt-1 text-xs text-stone-500">
                      Number of orders by current status
                    </p>
                  </div>

                  <span className="rounded-full bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-800">
                    {statistics.total} Orders
                  </span>
                </div>

                {loading ? (
                  <p className="mt-8 text-sm text-stone-500">
                    Loading analytics...
                  </p>
                ) : statistics.total === 0 ? (
                  <p className="mt-8 rounded-xl bg-[#fffaf3] p-6 text-center text-sm text-stone-500">
                    No order data available yet.
                  </p>
                ) : (
                  <div className="mt-7 space-y-5">
                    {orderChartData.map((item) => (
                      <ChartBar
                        key={item.label}
                        label={item.label}
                        value={item.value}
                        maximum={maxOrderCount}
                        colorClass={item.color}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* USER ROLE CHART */}
              <div className="rounded-3xl border border-orange-100 bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black text-red-950">
                      User Role Distribution
                    </h3>

                    <p className="mt-1 text-xs text-stone-500">
                      Registered accounts by role
                    </p>
                  </div>

                  <span className="rounded-full bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-800">
                    {statistics.totalUsers} Users
                  </span>
                </div>

                {loading ? (
                  <p className="mt-8 text-sm text-stone-500">
                    Loading user analytics...
                  </p>
                ) : statistics.totalUsers === 0 ? (
                  <p className="mt-8 rounded-xl bg-[#fffaf3] p-6 text-center text-sm text-stone-500">
                    No user data available yet.
                  </p>
                ) : (
                  <div className="mt-7 space-y-6">
                    {userChartData.map((item) => (
                      <ChartBar
                        key={item.label}
                        label={item.label}
                        value={item.value}
                        maximum={maxUserCount}
                        colorClass={item.color}
                      />
                    ))}

                    <div className="grid grid-cols-3 gap-2 border-t border-orange-100 pt-5">
                      {userChartData.map((item) => (
                        <div
                          key={item.label}
                          className="rounded-xl bg-[#fffaf3] p-3 text-center"
                        >
                          <p className="text-xs text-stone-500">
                            {item.label}
                          </p>

                          <p className="mt-1 text-xl font-black text-red-950">
                            {item.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <p className="mt-3 text-xs leading-5 text-stone-500">
              Analytics are calculated from the orders and user records
              returned by the Admin APIs. User figures depend on the
              server's user-list limit.
            </p>
          </section>

          {/* ORDER MANAGEMENT */}
          <section
            id="orders"
            className="mt-6 rounded-3xl border border-orange-100 bg-white p-6 shadow-sm md:p-8"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-bold uppercase tracking-widest text-orange-700">
                  Platform activity
                </p>

                <h2 className="mt-2 text-2xl font-black text-red-950">
                  Order Management
                </h2>

                <p className="mt-2 text-sm text-stone-500">
                  Review customer orders and update delivery status.
                </p>
              </div>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={loading}
                className="rounded-full border border-orange-200 px-5 py-3 text-sm font-bold text-red-800 transition hover:bg-orange-50 disabled:opacity-50"
              >
                {loading ? "Loading..." : "Refresh Dashboard"}
              </button>
            </div>

            {/* ORDER FILTER */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <label
                htmlFor="order-filter"
                className="text-sm font-semibold text-stone-700"
              >
                Filter orders:
              </label>

              <select
                id="order-filter"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                className="rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 outline-none focus:border-red-700"
              >
                <option value="all">All Orders</option>

                {ORDER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {formatStatus(status)}
                  </option>
                ))}
              </select>

              <span className="text-sm text-stone-500">
                {filteredOrders.length} order(s)
              </span>
            </div>

            {/* ORDER LOADING */}
            {loading && (
              <div className="mt-7 rounded-2xl bg-[#fffaf3] px-5 py-12 text-center">
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-orange-200 border-t-red-800" />

                <p className="mt-4 text-sm text-stone-600">
                  Loading platform orders...
                </p>
              </div>
            )}

            {/* NO ORDERS */}
            {!loading && !error && filteredOrders.length === 0 && (
              <div className="mt-7 rounded-2xl border border-dashed border-orange-200 bg-[#fffaf3] px-5 py-12 text-center">
                <h3 className="text-lg font-bold text-red-950">
                  No orders found
                </h3>

                <p className="mt-2 text-sm text-stone-600">
                  Orders matching this filter will appear here.
                </p>
              </div>
            )}

            {/* ORDERS */}
            {!loading && !error && filteredOrders.length > 0 && (
              <div className="mt-7 space-y-5">
                {filteredOrders.map((order) => (
                  <article
                    key={order._id}
                    className="rounded-2xl border border-orange-100 p-5 transition hover:border-orange-300"
                  >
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

                    {/* CUSTOMER AND DELIVERY DETAILS */}
                    <div className="mt-5 grid gap-3 rounded-xl bg-[#fffaf3] p-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                          Customer ID
                        </p>

                        <p className="mt-1 break-all text-sm font-semibold text-stone-800">
                          {order.customerId}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                          Delivery Date
                        </p>

                        <p className="mt-1 text-sm font-semibold text-red-900">
                          {formatDeliveryDate(order.deliveryDate)}
                        </p>
                      </div>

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
                          Payment Status
                        </p>

                        <p className="mt-1 text-sm font-semibold text-stone-800">
                          {formatStatus(order.paymentStatus || "unpaid")}
                        </p>
                      </div>

                      <div className="sm:col-span-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                          Delivery Address
                        </p>

                        <p className="mt-1 text-sm text-stone-800">
                          {order.deliveryAddress || "Not provided"}
                        </p>
                      </div>
                    </div>

                    {/* ORDER ITEMS */}
                    <div className="mt-5">
                      <h4 className="text-sm font-bold text-red-950">
                        Order Items
                      </h4>

                      <div className="mt-3 space-y-2">
                        {order.items.map((item, index) => (
                          <div
                            key={`${item.itemName}-${index}`}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-100 p-4"
                          >
                            <div>
                              <p className="font-bold text-stone-800">
                                {item.itemName}
                              </p>

                              <p className="mt-1 text-sm text-stone-500">
                                {item.quantity} ×{" "}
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

                    {/* TOTAL AND STATUS */}
                    <div className="mt-5 flex flex-wrap items-start justify-between gap-4 border-t border-orange-100 pt-5">
                      <div className="space-y-2 text-sm">
                        <p className="text-stone-600">
                          Payment Method:{" "}
                          <span className="font-semibold text-stone-800">
                            {formatStatus(
                              order.paymentMethod || "cash_on_delivery"
                            )}
                          </span>
                        </p>

                        <p className="text-stone-600">
                          Payment Status:{" "}
                          <span className="font-semibold text-stone-800">
                            {formatStatus(order.paymentStatus || "unpaid")}
                          </span>
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-xs font-bold uppercase tracking-widest text-stone-500">
                          Total Amount
                        </p>

                        <p className="mt-1 text-2xl font-black text-red-900">
                          {formatCurrency(
                            order.total ?? order.subtotal
                          )}
                        </p>
                      </div>
                    </div>

                    {/* UPDATE ORDER STATUS */}
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-orange-100 pt-5">
                      <div>
                        <label
                          htmlFor={`status-${order._id}`}
                          className="mb-2 block text-xs font-bold uppercase tracking-widest text-stone-500"
                        >
                          Update Order Status
                        </label>

                        <select
                          id={`status-${order._id}`}
                          value={order.status}
                          disabled={
                            updatingOrderId === order._id
                          }
                          onChange={(event) =>
                            void updateOrderStatus(
                              order._id,
                              event.target.value
                            )
                          }
                          className="min-w-48 rounded-xl border border-orange-200 bg-white px-4 py-3 text-sm font-semibold text-stone-700 outline-none focus:border-red-700 disabled:opacity-50"
                        >
                          {ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {formatStatus(status)}
                            </option>
                          ))}
                        </select>
                      </div>

                      {updatingOrderId === order._id && (
                        <p className="text-sm font-medium text-orange-700">
                          Updating order...
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* MENU APPROVAL */}
          <section
            id="menu-items"
            className="mt-6 rounded-3xl border border-orange-100 bg-white p-6 shadow-sm md:p-8"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-bold uppercase tracking-widest text-orange-700">
                  Vendor submissions
                </p>

                <h2 className="mt-2 text-2xl font-black text-red-950">
                  Menu Item Review
                </h2>

                <p className="mt-2 text-sm text-stone-500">
                  Review new pizzas submitted by Vendors before
                  they appear in the public menu.
                </p>
              </div>

              <span className="rounded-full bg-amber-100 px-4 py-2 text-sm font-bold text-amber-800">
                {loading
                  ? "Loading..."
                  : `${pendingMenuItems.length} Pending`}
              </span>
            </div>

            {loading && (
              <div className="mt-7 rounded-2xl bg-[#fffaf3] px-5 py-10 text-center">
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-orange-200 border-t-red-800" />

                <p className="mt-4 text-sm text-stone-600">
                  Loading menu submissions...
                </p>
              </div>
            )}

            {!loading &&
              !error &&
              pendingMenuItems.length === 0 && (
                <div className="mt-7 rounded-2xl border border-dashed border-orange-200 bg-[#fffaf3] px-5 py-12 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-100 text-2xl">
                    🍕
                  </div>

                  <h3 className="mt-4 text-lg font-bold text-red-950">
                    No pending menu submissions
                  </h3>

                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-600">
                    New Vendor pizza submissions will appear here for review.
                  </p>
                </div>
              )}

            {!loading &&
              !error &&
              pendingMenuItems.length > 0 && (
                <div className="mt-7 grid gap-5 lg:grid-cols-2">
                  {pendingMenuItems.map((item) => (
                    <article
                      key={item._id}
                      className="rounded-2xl border border-orange-100 p-5 transition hover:border-orange-300"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 text-2xl">
                          🍕
                        </div>

                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-bold ${getStatusClass(
                            item.status
                          )}`}
                        >
                          {formatStatus(item.status)}
                        </span>
                      </div>

                      <h3 className="mt-4 text-xl font-black text-red-950">
                        {item.itemName}
                      </h3>

                      <p className="mt-1 text-sm text-stone-500">
                        {item.category} · {item.location}
                      </p>

                      <p className="mt-3 text-2xl font-black text-red-900">
                        {formatCurrency(item.price)}
                      </p>

                      <p className="mt-3 text-sm leading-6 text-stone-600">
                        {item.description}
                      </p>

                      <div className="mt-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                          Ingredients
                        </p>

                        <div className="mt-2 flex flex-wrap gap-2">
                          {item.ingredients.map((ingredient, index) => (
                            <span
                              key={`${ingredient}-${index}`}
                              className="rounded-full bg-orange-50 px-3 py-1.5 text-xs text-stone-600"
                            >
                              {ingredient}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-5 space-y-2 border-t border-orange-100 pt-4 text-xs text-stone-500">
                        <p className="break-all">
                          Vendor ID: {item.vendorId}
                        </p>

                        <p>
                          Submitted: {formatDate(item.createdAt)}
                        </p>
                      </div>

                      <div className="mt-5 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            void reviewMenuItem(item, "approved")
                          }
                          disabled={reviewingMenuId !== null}
                          className="flex-1 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {reviewingMenuId === item._id
                            ? "Processing..."
                            : "Approve"}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void reviewMenuItem(item, "rejected")
                          }
                          disabled={reviewingMenuId !== null}
                          className="flex-1 rounded-xl border border-red-200 px-5 py-3 text-sm font-bold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {reviewingMenuId === item._id
                            ? "Processing..."
                            : "Reject"}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
          </section>

          {/* USER MANAGEMENT */}
          <section
            id="users"
            className="mt-6 rounded-3xl border border-orange-100 bg-white p-6 shadow-sm md:p-8"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-bold uppercase tracking-widest text-orange-700">
                  Platform accounts
                </p>

                <h2 className="mt-2 text-2xl font-black text-red-950">
                  Manage Users
                </h2>

                <p className="mt-2 text-sm text-stone-500">
                  View registered accounts and manage customer/vendor roles.
                </p>
              </div>

              <div className="rounded-2xl bg-orange-50 px-5 py-3">
                <p className="text-xs font-semibold text-stone-500">
                  Total Users
                </p>

                <p className="mt-1 text-2xl font-black text-red-900">
                  {loading ? "..." : users.length}
                </p>
              </div>
            </div>

            {/* ROLE STATISTICS */}
            <div className="mt-6 grid grid-cols-3 gap-3">
              {[
                {
                  label: "Customers",
                  value: statistics.customers,
                },
                {
                  label: "Vendors",
                  value: statistics.vendors,
                },
                {
                  label: "Admins",
                  value: statistics.admins,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-orange-100 bg-[#fffaf3] p-4"
                >
                  <p className="text-xs font-medium text-stone-500">
                    {item.label}
                  </p>

                  <p className="mt-1 text-2xl font-black text-red-950">
                    {loading ? "..." : item.value}
                  </p>
                </div>
              ))}
            </div>

            {/* USER FILTER */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <label
                htmlFor="user-filter"
                className="text-sm font-semibold text-stone-700"
              >
                Filter users:
              </label>

              <select
                id="user-filter"
                value={userFilter}
                onChange={(event) =>
                  setUserFilter(event.target.value)
                }
                className="rounded-xl border border-orange-200 bg-white px-4 py-3 text-sm font-medium text-stone-700 outline-none focus:border-red-700"
              >
                <option value="all">All Users</option>
                <option value="admin">Admins</option>
                <option value="vendor">Vendors</option>
                <option value="customer">Customers</option>
              </select>

              <span className="text-sm text-stone-500">
                {filteredUsers.length} user(s)
              </span>
            </div>

            {/* USER LOADING */}
            {loading && (
              <div className="mt-7 rounded-2xl bg-[#fffaf3] px-5 py-10 text-center">
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-orange-200 border-t-red-800" />

                <p className="mt-4 text-sm text-stone-600">
                  Loading users...
                </p>
              </div>
            )}

            {/* NO USERS */}
            {!loading &&
              !error &&
              filteredUsers.length === 0 && (
                <div className="mt-7 rounded-2xl border border-dashed border-orange-200 bg-[#fffaf3] px-5 py-12 text-center">
                  <h3 className="text-lg font-bold text-red-950">
                    No users found
                  </h3>

                  <p className="mt-2 text-sm text-stone-600">
                    No accounts match this filter.
                  </p>
                </div>
              )}

            {/* USER TABLE */}
            {!loading &&
              !error &&
              filteredUsers.length > 0 && (
                <div className="mt-7 overflow-x-auto rounded-2xl border border-orange-100">
                  <table className="w-full min-w-[850px] text-left text-sm">
                    <thead className="bg-[#fff4e5] text-stone-700">
                      <tr>
                        <th className="px-5 py-4 font-bold">User</th>
                        <th className="px-5 py-4 font-bold">Email</th>
                        <th className="px-5 py-4 font-bold">Current Role</th>
                        <th className="px-5 py-4 font-bold">Change Role</th>
                        <th className="px-5 py-4 font-bold">Joined</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-orange-100">
                      {filteredUsers.map((user) => {
                        const canChangeRole =
                          user.role === "customer" ||
                          user.role === "vendor";

                        const selectedRole = roleDrafts[user.id];

                        const isUpdating =
                          updatingRoleUserId === user.id;

                        return (
                          <tr
                            key={user.id}
                            className="transition hover:bg-orange-50/50"
                          >
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                {user.image ? (
                                  <img
                                    src={user.image}
                                    alt={user.name || "User"}
                                    className="h-10 w-10 rounded-full border border-orange-100 object-cover"
                                  />
                                ) : (
                                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-100 font-bold text-red-900">
                                    {(user.name || user.email || "U")
                                      .charAt(0)
                                      .toUpperCase()}
                                  </div>
                                )}

                                <span className="font-bold text-stone-800">
                                  {user.name || "Unnamed User"}
                                </span>
                              </div>
                            </td>

                            <td className="px-5 py-4 text-stone-600">
                              {user.email}
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className={`rounded-full px-3 py-1.5 text-xs font-bold ${getStatusClass(
                                  user.role
                                )}`}
                              >
                                {formatStatus(user.role)}
                              </span>
                            </td>

                            <td className="px-5 py-4">
                              {canChangeRole ? (
                                <div className="flex items-center gap-2">
                                  <select
                                    aria-label={`Change role for ${user.email}`}
                                    value={selectedRole || user.role}
                                    disabled={
                                      isUpdating ||
                                      updatingRoleUserId !== null
                                    }
                                    onChange={(event) => {
                                      const value = event.target.value;

                                      if (
                                        value === "customer" ||
                                        value === "vendor"
                                      ) {
                                        setRoleDrafts((previousDrafts) => ({
                                          ...previousDrafts,
                                          [user.id]: value,
                                        }));
                                      }
                                    }}
                                    className="rounded-lg border border-orange-200 bg-white px-3 py-2 text-sm font-medium text-stone-700 outline-none focus:border-red-700 disabled:opacity-50"
                                  >
                                    <option value="customer">
                                      Customer
                                    </option>

                                    <option value="vendor">
                                      Vendor
                                    </option>
                                  </select>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      void updateUserRole(user)
                                    }
                                    disabled={
                                      isUpdating ||
                                      updatingRoleUserId !== null ||
                                      !selectedRole ||
                                      selectedRole === user.role
                                    }
                                    className="rounded-lg bg-red-800 px-3 py-2 text-xs font-bold text-white transition hover:bg-red-900 disabled:cursor-not-allowed disabled:opacity-40"
                                  >
                                    {isUpdating ? "Saving..." : "Save"}
                                  </button>
                                </div>
                              ) : (
                                <span className="text-xs font-medium text-stone-400">
                                  Protected account
                                </span>
                              )}
                            </td>

                            <td className="px-5 py-4 text-stone-600">
                              {formatDate(user.createdAt)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

            <p className="mt-4 text-xs leading-5 text-stone-500">
              Admin accounts are protected. Only Customer and Vendor roles can be changed.
              User statistics are based on accounts returned by the API.
            </p>
          </section>

          {/* SUBSCRIPTION TRANSACTIONS */}
          <section
            id="transactions"
            className="mt-6 rounded-3xl border border-orange-100 bg-white p-6 shadow-sm md:p-8"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-bold uppercase tracking-widest text-orange-700">
                  Subscription activity
                </p>

                <h2 className="mt-2 text-2xl font-black text-red-950">
                  Transactions
                </h2>

                <p className="mt-2 text-sm text-stone-500">
                  View vendor subscription payment records. Payment records are read-only.
                </p>
              </div>

              <button
                type="button"
                onClick={handleRefreshTransactions}
                disabled={transactionsLoading}
                className="rounded-full border border-orange-200 px-5 py-3 text-sm font-bold text-red-800 transition hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {transactionsLoading
                  ? "Loading..."
                  : "Refresh Transactions"}
              </button>
            </div>

            {transactionsError && (
              <div
                role="alert"
                className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
              >
                {transactionsError}
              </div>
            )}

            {transactionsLoading ? (
              <div className="mt-7 rounded-2xl bg-[#fffaf3] px-5 py-12 text-center">
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-orange-200 border-t-red-800" />

                <p className="mt-4 text-sm text-stone-600">
                  Loading subscription transactions...
                </p>
              </div>
            ) : transactions.length === 0 ? (
              <div className="mt-7 rounded-2xl border border-dashed border-orange-200 bg-[#fffaf3] px-5 py-12 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-100 text-2xl">
                  💳
                </div>

                <h3 className="mt-4 text-lg font-bold text-red-950">
                  No transactions yet
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-600">
                  Verified vendor Premium subscription payment records will appear here after Stripe confirms a payment.
                </p>
              </div>
            ) : (
              <>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-stone-600">
                    {transactions.length} transaction(s)
                  </p>

                  <p className="text-xs text-stone-500">
                    Latest 100 records
                  </p>
                </div>

                <div className="mt-4 overflow-x-auto rounded-2xl border border-orange-100">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="bg-[#fff4e5] text-stone-700">
                      <tr>
                        <th className="px-5 py-4 font-bold">Vendor</th>
                        <th className="px-5 py-4 font-bold">Email</th>
                        <th className="px-5 py-4 font-bold">Plan</th>
                        <th className="px-5 py-4 font-bold">Amount</th>
                        <th className="px-5 py-4 font-bold">Payment Status</th>
                        <th className="px-5 py-4 font-bold">Transaction Date</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-orange-100">
                      {transactions.map((transaction) => (
                        <tr
                          key={transaction.id}
                          className="transition hover:bg-orange-50/50"
                        >
                          <td className="px-5 py-4">
                            <div>
                              <p className="font-bold text-stone-800">
                                {transaction.vendorName}
                              </p>

                              <p className="mt-1 max-w-[180px] truncate text-xs text-stone-400">
                                {transaction.vendorId}
                              </p>
                            </div>
                          </td>

                          <td className="px-5 py-4 text-stone-600">
                            {transaction.vendorEmail}
                          </td>

                          <td className="px-5 py-4">
                            <span className="rounded-full bg-orange-100 px-3 py-1.5 text-xs font-bold text-orange-800">
                              {formatStatus(transaction.plan)}
                            </span>
                          </td>

                          <td className="px-5 py-4 whitespace-nowrap font-bold text-red-900">
                            {transaction.currency}{" "}
                            {Number(transaction.amount || 0).toFixed(2)}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${getStatusClass(
                                transaction.status || "unknown"
                              )}`}
                            >
                              {formatStatus(
                                transaction.status || "unknown"
                              )}
                            </span>
                          </td>

                          <td className="px-5 py-4 whitespace-nowrap text-stone-600">
                            {formatDate(transaction.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
