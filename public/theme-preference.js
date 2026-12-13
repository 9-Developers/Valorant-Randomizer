(() => {
  "use strict";

  // Translate old preferences before the shared switcher reads them.
  try {
    const theme = localStorage.getItem("theme");
    if (theme === "light") localStorage.setItem("theme", "latte");
    if (theme === "dark") localStorage.setItem("theme", "mocha");
  } catch {
    // Storage may be unavailable; the shared switcher can still follow the OS.
  }

  // Match the browser chrome to the chosen flavor's base color.
  const bases = {
    latte: "#eff1f5",
    frappe: "#303446",
    macchiato: "#24273a",
    mocha: "#1e1e2e",
  };
  const root = document.documentElement;
  function syncThemeColor() {
    const color = bases[root.dataset.theme];
    if (!color) return;
    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
      meta.content = color;
    }
  }
  syncThemeColor();
  new MutationObserver(syncThemeColor).observe(root, { attributeFilter: ["data-theme"] });
})();
