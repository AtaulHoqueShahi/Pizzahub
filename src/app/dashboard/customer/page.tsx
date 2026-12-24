import Link from "next/link";

const stats = [
  { title: "Total Orders", value: 0 },
  { title: "Pending", value: 0 },
  { title: "Accepted", value: 0 },
  { title: "Rejected", value: 0 },
];

export default function CustomerDashboard() {
  return (
    <main className="mx-auto min-h-screen max-w-7xl px-6 py-10">
      <div className="grid gap-8 md:grid-cols-[240px_1fr]">
        <aside className="rounded-2xl bg-red-950 p-6 text-white">
          <h2 className="text-2xl font-black">Customer Panel</h2>

          <nav className="mt-6 flex flex-col gap-4">
            <a href="#overview" className="rounded-lg bg-red-800 p-3">
              Overview
            </a>

            <a href="#orders" className="rounded-lg p-3 hover:bg-red-800">
              My Orders
            </a>

            <Link href="/menu" className="rounded-lg p-3 hover:bg-red-800">
              Browse Menu
            </Link>
          </nav>
        </aside>

        <div>
          <section id="overview">
            <h1 className="text-4xl font-black text-red-900">
              Customer Dashboard
            </h1>

            <p className="mt-3 text-stone-600">
              View your orders and delivery activity.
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
            id="orders"
            className="mt-10 rounded-2xl border border-orange-200 bg-white p-6"
          >
            <h2 className="text-2xl font-bold text-red-900">
              My Orders
            </h2>

            <p className="mt-4 text-stone-600">
              You have no orders yet.
            </p>

            <Link
              href="/menu"
              className="mt-6 inline-block rounded-full bg-red-700 px-6 py-3 font-bold text-white hover:bg-red-800"
            >
              Browse Pizzas
            </Link>
          </section>
        </div>
      </div>
    </main>
  );
}