import Link from "next/link";

const navigation = [
  { label: "Overview", href: "#overview", active: true },
  { label: "My menu items", href: "#menu-items", active: false },
  { label: "Customer orders", href: "#orders", active: false },
  { label: "Subscription", href: "#subscription", active: false },
];

export default function VendorDashboard() {
  return (
    <main className="min-h-screen bg-[#faf7f2]">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-8 md:grid-cols-[250px_1fr] md:px-8">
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
              Your restaurant menu
            </p>
            <p className="mt-1 text-sm leading-6 text-stone-600">
              Published menu items are visible in the public menu.
            </p>
            <Link
              href="/menu"
              className="mt-4 inline-flex text-sm font-bold text-red-800 underline underline-offset-4"
            >
              View public menu
            </Link>
          </div>
        </aside>

        <div>
          <section
            id="overview"
            className="rounded-3xl bg-[#fff0dc] px-6 py-8 md:px-9 md:py-10"
          >
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-orange-800">
              Restaurant workspace
            </p>

            <h1 className="mt-3 text-3xl font-black tracking-tight text-red-950 md:text-4xl">
              Vendor dashboard
            </h1>

            <p className="mt-3 max-w-2xl leading-7 text-stone-700">
              Manage menu items, orders, and your subscription from
              one place.
            </p>
          </section>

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
                  My menu items
                </h2>
              </div>

              <Link
                href="/menu"
                className="rounded-full bg-red-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-900"
              >
                View menu
              </Link>
            </div>

            <div className="mt-7 rounded-2xl border border-dashed border-orange-200 bg-[#fffaf3] px-5 py-12 text-center">
              <div
                aria-hidden="true"
                className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-100 text-2xl"
              >
                🍕
              </div>

              <h3 className="mt-4 text-lg font-bold text-red-950">
                Vendor menu management is not connected yet
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-600">
                Add, edit, and manage restaurant menu items here once
                the vendor tools are implemented.
              </p>
            </div>
          </section>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section
              id="orders"
              className="rounded-3xl border border-orange-100 bg-white p-6 shadow-sm"
            >
              <p className="text-sm font-bold uppercase tracking-widest text-orange-700">
                Order management
              </p>

              <h2 className="mt-2 text-xl font-black text-red-950">
                Customer orders
              </h2>

              <p className="mt-3 text-sm leading-6 text-stone-600">
                Customer order data and status actions will appear
                here when order management is connected.
              </p>
            </section>

            <section
              id="subscription"
              className="rounded-3xl border border-orange-100 bg-white p-6 shadow-sm"
            >
              <p className="text-sm font-bold uppercase tracking-widest text-orange-700">
                Plan information
              </p>

              <h2 className="mt-2 text-xl font-black text-red-950">
                Subscription
              </h2>

              <p className="mt-3 text-sm leading-6 text-stone-600">
                Subscription details and upgrade options will appear
                here when the vendor subscription feature is connected.
              </p>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}