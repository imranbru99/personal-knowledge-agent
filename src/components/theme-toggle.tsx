"use client";

import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark" | "unknown">("unknown");

  useEffect(() => {
    setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    localStorage.setItem("theme", next);
    setTheme(next);
  }

  const label = theme === "dark" ? "Use light theme" : "Use dark theme";
  const text = theme === "unknown" ? "Theme" : theme === "dark" ? "Light" : "Dark";

  return (
    <button
      type="button"
      className="btn btn-ghost btn-small"
      onClick={toggle}
      aria-pressed={theme === "dark"}
      aria-label={label}
    >
      {text}
    </button>
  );
}
