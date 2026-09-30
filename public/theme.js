(() => {
  "use strict";

  const themes = new Set(["system", "latte", "frappe", "macchiato", "mocha"]);
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  let preference = "system";

  function normalize(value) {
    if (value === "light") return "latte";
    if (value === "dark") return "mocha";
    return themes.has(value) ? value : "system";
  }

  function apply() {
    document.documentElement.dataset.theme =
      preference === "system"
        ? systemTheme.matches ? "mocha" : "latte"
        : preference;
    const switcher = document.getElementById("theme-switcher");
    if (!switcher) return;
    for (const button of switcher.querySelectorAll("button[data-theme-value]")) {
      const selected = button.dataset.themeValue === preference;
      button.setAttribute("aria-pressed", String(selected));
      if (!selected) continue;
      const icon = button.querySelector("svg");
      const label = button.querySelector(".theme-label");
      if (icon) document.getElementById("theme-summary-icon")?.replaceChildren(icon.cloneNode(true));
      if (label) document.getElementById("theme-summary-label").textContent = label.textContent;
    }
  }

  try {
    preference = normalize(localStorage.getItem("theme"));
  } catch {
    // The system theme also works when browser storage is unavailable.
  }
  apply();

  window.randomizerTheme = Object.freeze({
    get: () => preference,
    set(value) {
      preference = normalize(value);
      try {
        localStorage.setItem("theme", preference);
      } catch {
        // Keep the selected theme for this page even without storage.
      }
      apply();
    },
  });

  systemTheme.addEventListener("change", apply);
  window.addEventListener("storage", (event) => {
    if (event.key === "theme" || event.key === null) {
      preference = normalize(event.newValue);
      apply();
    }
  });

  function initialize() {
    const switcher = document.getElementById("theme-switcher");
    const summary = switcher?.querySelector("summary");
    if (!switcher || !summary) return;
    apply();

    function close(restoreFocus = false) {
      switcher.open = false;
      if (restoreFocus) summary.focus({ preventScroll: true });
    }

    switcher.addEventListener("click", (event) => {
      const button = event.target instanceof Element
        ? event.target.closest("button[data-theme-value]")
        : null;
      if (!button || !switcher.contains(button)) return;
      window.randomizerTheme.set(button.dataset.themeValue);
      close(true);
    });
    switcher.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && switcher.open) {
        event.preventDefault();
        close(true);
      }
    });
    switcher.addEventListener("focusout", (event) => {
      if (event.relatedTarget instanceof Node && !switcher.contains(event.relatedTarget)) close();
    });
    document.addEventListener("click", (event) => {
      if (event.target instanceof Node && !switcher.contains(event.target)) close();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
