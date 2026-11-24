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
})();
