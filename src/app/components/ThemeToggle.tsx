"use client";

import { useEffect, useSyncExternalStore } from "react";

type Theme = "light" | "dark";

function getTheme(): Theme {
  return localStorage.getItem("pizzahub-theme") === "dark"
    ? "dark"
    : "light";
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("pizzahub-theme-change", callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("pizzahub-theme-change", callback);
  };
}

export default function ThemeToggle() {
  const theme = useSyncExternalStore(
    subscribe,
    getTheme,
    () => "light" as Theme
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";

    localStorage.setItem("pizzahub-theme", next);
    window.dispatchEvent(new Event("pizzahub-theme-change"));
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
      className="rounded-full border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-semibold text-red-900 transition hover:bg-orange-100"
    >
      {theme === "light" ? "Dark mode" : "Light mode"}
    </button>
  );
}