import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center px-6 py-16">
      <section className="max-w-lg rounded-3xl border border-orange-200 bg-white p-8 text-center shadow-sm">
        <p className="text-7xl" aria-hidden="true">
          🍕
        </p>

        <p className="mt-5 text-sm font-bold uppercase tracking-widest text-orange-700">
          Page not found
        </p>

        <h1 className="mt-3 text-4xl font-black text-red-900">
          This slice is missing.
        </h1>

        <p className="mt-4 leading-7 text-stone-600">
          The page may have moved, or the address might be incorrect.
        </p>

        <Link
          href="/"
          className="mt-7 inline-block rounded-full bg-red-700 px-6 py-3 font-bold text-white hover:bg-red-800"
        >
          Back to Home
        </Link>
      </section>
    </main>
  );
}
