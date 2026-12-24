import Link from "next/link";

const stats = [
  { title: "Registered Users", value: 0 },
  { title: "Vendors", value: 0 },
  { title: "Customers", value: 0 },
  { title: "Menu Items", value: 0 },
  { title: "Pending Reviews", value: 0 },
  { title: "Transactions", value: 0 },
];

export default function AdminDashboard() {
  return (
    <main className="mx-auto min-h-screen max-w-7xl px-6 py-10">
      <div className="grid gap-8 md:grid-cols-[240px_1fr]">
        <aside className="self-start rounded-2xl bg-red-950 p-6 text-white">
          <h2 className="text-2xl font-black">Admin Panel</h2>

          <nav className="mt-6 flex flex-col gap-3">
            <a href="#overview" className="rounded-lg bg-red-800 p-3">
              Overview
            </a>

            <a href="#users" className="rounded-lg p-3 hover:bg-red-800">
              Manage Users
            </a>

            <a href="#items" className="rounded-lg p-3 hover:bg-red-800">
              Menu Items
            </a>

            <a
              href="#transactions"
              className="rounded-lg p-3 hover:bg-red-800"
            >
              Transactions
            </a>
          </nav>
        </aside>

        <div>
          <section id="overview">
            <h1 className="text-4xl font-black text-red-900">
              Admin Dashboard
            </h1>

            <p className="mt-3 text-stone-600">
              Review PizzaHub activity and platform information.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
            id="users"
            className="mt-8 rounded-2xl border border-orange-200 bg-white p-6"
          >
            <h2 className="text-2xl font-bold text-red-900">
              Manage Users
            </h2>

            <p className="mt-3 text-stone-600">
              User list and role filters will appear here.
            </p>
          </section>

          <section
            id="items"
            className="mt-8 rounded-2xl border border-orange-200 bg-white p-6"
          >
            <h2 className="text-2xl font-bold text-red-900">
              Manage Menu Items
            </h2>

            <p className="mt-3 text-stone-600">
              Submitted menu items and review actions will appear here.
            </p>

            <Link
              href="/menu"
              className="mt-5 inline-block rounded-full bg-red-700 px-6 py-3 font-bold text-white"
            >
              View Public Menu
            </Link>
          </section>

          <section
            id="transactions"
            className="mt-8 rounded-2xl border border-orange-200 bg-white p-6"
          >
            <h2 className="text-2xl font-bold text-red-900">
              Transactions
            </h2>

            <p className="mt-3 text-stone-600">
              Subscription payment records will appear here.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}