(() => {
  "use strict";

  const settings = {
    armor: ["armor", "naked"],
    loadout: ["weapon", "sidearm", "primary", "both"],
  };
  let storageRestored = false;
  let requestFocus = null;
  let submittedFocus = null;
  let pendingBusy = null;

  function readSetting(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function saveSettings(form) {
    if (!storageRestored || form.id !== "weapon-form") return;
    const data = new FormData(form);
    try {
      for (const key of ["money", "armor", "loadout"]) {
        const value = data.get(key);
        if (typeof value === "string") localStorage.setItem(key, value);
      }
    } catch {
      // Randomization still works with browser storage disabled.
    }
  }

  function restoreSettings(form) {
    let changed = false;
    for (const [key, allowed] of Object.entries(settings)) {
      const saved = readSetting(key);
      if (!allowed.includes(saved)) continue;
      const input = Array.from(form.querySelectorAll(`input[name="${key}"]`))
        .find((option) => option.value === saved);
      if (input && !input.checked) {
        input.checked = true;
        changed = true;
      }
    }

    const money = form.querySelector('input[name="money"]');
    const savedMoney = readSetting("money");
    if (money && savedMoney !== null && /^\d+$/.test(savedMoney)) {
      const amount = Number(savedMoney);
      if (Number.isSafeInteger(amount)) {
        const minimum = money.min === "" ? 0 : Number(money.min);
        const maximum = money.max === "" ? 9000 : Number(money.max);
        const value = String(Math.min(maximum, Math.max(minimum, amount)));
        if (money.value !== value) {
          money.value = value;
          changed = true;
        }
      }
    }
    return changed;
  }

  function setError(message) {
    const status = document.getElementById("request-error");
    if (!status) return;
    status.textContent = message;
    status.hidden = !message;
  }

  document.addEventListener("change", (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    const form = input.form;
    if (!form || form.id !== "weapon-form") return;
    if (input.name !== "money" && input.name !== "armor" && input.name !== "loadout") return;
    if (!form.reportValidity()) return;
    saveSettings(form);
    form.requestSubmit();
  });

  document.addEventListener("submit", (event) => {
    if (!(event.target instanceof HTMLFormElement)) return;
    saveSettings(event.target);
    const active = document.activeElement;
    requestFocus = active?.id && event.target.contains(active)
      ? { formId: event.target.id, elementId: active.id, ctx: null }
      : null;
    submittedFocus = requestFocus;
    const submitter = event.submitter;
    pendingBusy = submitter instanceof HTMLButtonElement && submitter.dataset.busyLabel
      ? { button: submitter, label: submitter.textContent, ctx: null }
      : null;
  }, true);

  document.addEventListener("htmx:before:request", (event) => {
    setError("");
    const { ctx } = event.detail;
    if (requestFocus) requestFocus.ctx = ctx;
    if (submittedFocus) submittedFocus.ctx = ctx;
    // Label only requests that actually start; dropped submissions keep the original text.
    if (pendingBusy) {
      pendingBusy.ctx = ctx;
      pendingBusy.button.textContent = pendingBusy.button.dataset.busyLabel;
    }
  });

  function restoreFocus(event) {
    if (!requestFocus || requestFocus.ctx !== event.detail.ctx) return;
    const { formId, elementId } = requestFocus;
    requestFocus = null;
    const active = document.activeElement;
    if (active !== document.body && active !== document.documentElement && active?.id !== elementId) return;
    const form = document.getElementById(formId);
    const target = document.getElementById(elementId);
    if (target instanceof HTMLElement && form?.contains(target) && !target.matches(":disabled")) {
      target.focus({ preventScroll: true });
    }
  }

  document.addEventListener("htmx:after:swap", (event) => {
    const form = document.getElementById("weapon-form");
    if (form && event.target === form) {
      // Replacing a form briefly puts old and new radio groups in the DOM.
      // Restore the server-rendered selection after the old group is removed.
      for (const input of form.querySelectorAll('input[type="radio"]')) {
        input.checked = input.defaultChecked;
      }
    }
    restoreFocus(event);
  });
  document.addEventListener("htmx:finally:request", (event) => {
    if (requestFocus?.ctx === event.detail.ctx) requestFocus = null;
    // A successful swap replaces the button; restore it after errors.
    if (pendingBusy?.ctx === event.detail.ctx) {
      if (pendingBusy.button.isConnected) pendingBusy.button.textContent = pendingBusy.label;
      pendingBusy = null;
    }
  });
  // A user navigating elsewhere while the request runs keeps their new focus.
  document.addEventListener("pointerdown", () => { requestFocus = null; });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Tab") requestFocus = null;
  });
  document.addEventListener("focusin", (event) => {
    if (requestFocus && event.target !== document.body && event.target.id !== requestFocus.elementId) {
      requestFocus = null;
    }
  });

  function restoreErrorFocus(event) {
    const focus = submittedFocus;
    if (!focus || focus.ctx !== event.detail.ctx) return;
    // HTMX re-enables hx-disable targets after the request lifecycle ends.
    setTimeout(() => {
      if (submittedFocus !== focus) return;
      submittedFocus = null;
      const active = document.activeElement;
      if (active !== document.body && active !== document.documentElement) return;
      const form = document.getElementById(focus.formId);
      const target = document.getElementById(focus.elementId);
      if (target instanceof HTMLElement && form?.contains(target) && !target.matches(":disabled")) {
        target.focus({ preventScroll: true });
      }
    }, 0);
  }

  document.addEventListener("htmx:response:error", (event) => {
    const status = event.detail.ctx.response.status;
    setError(status === 422
      ? "Some choices are invalid. Review your selections and try again."
      : "The request could not be completed. Please try again.");
    restoreErrorFocus(event);
  });
  document.addEventListener("htmx:error", (event) => {
    setError("The request could not be completed. Check your connection and try again.");
    restoreErrorFocus(event);
  });

  function initialize() {
    const form = document.getElementById("weapon-form");
    const changed = form instanceof HTMLFormElement && restoreSettings(form);
    storageRestored = true;
    if (changed) form.requestSubmit();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
