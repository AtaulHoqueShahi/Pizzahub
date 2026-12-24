"use client";

import { motion } from "motion/react";

const steps = [
  {
    number: "01",
    title: "Explore",
    description: "Browse pizza menus from local restaurants.",
  },
  {
    number: "02",
    title: "Choose",
    description: "Pick a pizza that looks delicious to you.",
  },
  {
    number: "03",
    title: "Enjoy",
    description: "Place your order and look forward to pizza time.",
  },
];

export default function HowItWorks() {
  return (
    <section className="bg-[#fff0d8] px-6 py-14">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-3xl font-black text-red-900">
          How PizzaHub Works
        </h2>

        <div className="mt-7 grid gap-5 md:grid-cols-3">
          {steps.map((step, index) => (
            <motion.article
              key={step.number}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, delay: index * 0.12 }}
              className="rounded-2xl border border-orange-200 bg-white p-6"
            >
              <p className="text-sm font-black text-orange-700">
                STEP {step.number}
              </p>

              <h3 className="mt-3 text-xl font-bold text-red-900">
                {step.title}
              </h3>

              <p className="mt-2 text-stone-600">
                {step.description}
              </p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}