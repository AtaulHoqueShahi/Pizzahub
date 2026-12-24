import Link from "next/link";

const stats = [
  { title: "Total Menu Items", value: 0 },
  { title: "Active Items", value: 0 },
  { title: "Pending Orders", value: 0 },
  { title: "Accepted Orders", value: 0 },
];

export default function VendorDashboard() {
  return (
    <main className="mx-auto min-h-screen max-w-7xl px-6 py-10">
      <div className="grid gap-8 md:grid-cols-[240px_1fr]">
        <aside className="self-start rounded-2xl bg-red-950 p-6 text-white">
          <h2 className="text-2xl font-black">Vendor Panel</h2>

          <nav className="mt-6 flex flex-col gap-3">
            <a href="#overview" className="rounded-lg bg-red-800 p-3">
              Overview
            </a>

            <a href="#menu-items" className="rounded-lg p-3 hover:bg-red-800">
              My Menu Items
            </a>

            <a href="#orders" className="rounded-lg p-3 hover:bg-red-800">
              Customer Orders
            </a>

            <a href="#subscription" className="rounded-lg p-3 hover:bg-red-800">
              Subscription
            </a>
          </nav>
        </aside>

        <div>
          <section id="overview">
            <h1 className="text-4xl font-black text-red-900">
              Vendor Dashboard
            </h1>

            <p className="mt-3 text-stone-600">
              Manage your restaurant menu and customer orders.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => (
                <article
                  key={stat.title}
                  className="rounded-2xl border border-orange-200 bg-white p-6 shadow-sm"
                >
                  <p className="font-medium text-stone-600">
                    {stat.title}
                  </p>

                  <p className="mt-3 text-4xl font-black text-red-800">
                    {stat.value}
                  </p>
                </article>
              ))}
            </div>
          </section>

          <section
            id="menu-items"
            className="mt-8 rounded-2xl border border-orange-200 bg-white p-6"
          >
            <h2 className="text-2xl font-bold text-red-900">
              My Menu Items
            </h2>

            <p className="mt-3 text-stone-600">
              Your restaurant menu items will appear here.
            </p>

            <Link
              href="/menu"
              className="mt-5 inline-block rounded-full bg-red-700 px-6 py-3 font-bold text-white"
            >
              Browse Menu
            </Link>
          </section>

          <section
            id="orders"
            className="mt-8 rounded-2xl border border-orange-200 bg-white p-6"
          >
            <h2 className="text-2xl font-bold text-red-900">
              Customer Orders
            </h2>

            <p className="mt-3 text-stone-600">
              No customer orders yet.
            </p>
          </section>

          <section
            id="subscription"
            className="mt-8 rounded-2xl border border-orange-200 bg-white p-6"
          >
            <h2 className="text-2xl font-bold text-red-900">
              Subscription
            </h2>

            <p className="mt-3 text-lg font-semibold text-red-700">
              Free Plan
            </p>

            <ul className="mt-4 list-inside list-disc space-y-2 text-stone-600">
              <li>Up to 3 active menu items</li>
              <li>Basic dashboard</li>
              <li>Order management</li>
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}