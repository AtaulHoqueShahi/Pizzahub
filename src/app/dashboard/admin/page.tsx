import Link from "next/link";

const navigation = [
  { label: "Overview", href: "#overview", active: true },
  { label: "Manage users", href: "#users", active: false },
  { label: "Menu review", href: "#menu-items", active: false },
  { label: "Transactions", href: "#transactions", active: false },
];

export default function AdminDashboard() {
  return (
    <main className="min-h-screen bg-[#faf7f2]">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-8 md:grid-cols-[250px_1fr] md:px-8">
        <aside className="h-fit rounded-3xl border border-orange-100 bg-white p-5 shadow-sm">
          <Link href="/" className="text-2xl font-black text-red-950">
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
                className={`block rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  item.active
                    ? "bg-red-800 text-white"
                    : "text-stone-700 hover:bg-orange-50 hover:text-red-800"
                }`}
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

        <div>
          <section
            id="overview"
            className="rounded-3xl bg-[#fff0dc] px-6 py-8 md:px-9 md:py-10"
          >
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-orange-800">
              Administration workspace
            </p>

            <h1 className="mt-3 text-3xl font-black tracking-tight text-red-950 md:text-4xl">
              Admin dashboard
            </h1>

            <p className="mt-3 max-w-2xl leading-7 text-stone-700">
              Review platform users, menu submissions, and subscription
              transactions.
            </p>
          </section>

          <section
            id="users"
            className="mt-6 rounded-3xl border border-orange-100 bg-white p-6 shadow-sm md:p-8"
          >
            <p className="text-sm font-bold uppercase tracking-widest text-orange-700">
              Platform accounts
            </p>

            <h2 className="mt-2 text-2xl font-black text-red-950">
              Manage users
            </h2>

            <div className="mt-6 rounded-2xl border border-dashed border-orange-200 bg-[#fffaf3] px-5 py-10">
              <h3 className="font-bold text-red-950">
                User management is not connected yet
              </h3>

              <p className="mt-2 text-sm leading-6 text-stone-600">
                User records and account actions will appear here
                when admin tools are implemented.
              </p>
            </div>
          </section>

          <section
            id="menu-items"
            className="mt-6 rounded-3xl border border-orange-100 bg-white p-6 shadow-sm md:p-8"
          >
            <p className="text-sm font-bold uppercase tracking-widest text-orange-700">
              Content review
            </p>

            <h2 className="mt-2 text-2xl font-black text-red-950">
              Menu item review
            </h2>

            <p className="mt-3 text-sm leading-6 text-stone-600">
              Submitted menu items, approval actions, and item status
              controls will appear here when review tools are connected.
            </p>

            <Link
              href="/menu"
              className="mt-5 inline-block rounded-full bg-red-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-900"
            >
              View public menu
            </Link>
          </section>

          <section
            id="transactions"
            className="mt-6 rounded-3xl border border-orange-100 bg-white p-6 shadow-sm md:p-8"
          >
            <p className="text-sm font-bold uppercase tracking-widest text-orange-700">
              Subscription activity
            </p>

            <h2 className="mt-2 text-2xl font-black text-red-950">
              Transactions
            </h2>

            <p className="mt-3 text-sm leading-6 text-stone-600">
              Verified vendor subscription records will appear here
              when payment processing is connected.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}