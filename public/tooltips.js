(() => {
  "use strict";

  let current = null;
  let hoveredGroup = null;
  let overTooltip = false;
  let pinned = false;
  let closeTimer;

  function groupFor(target) {
    const group = target instanceof Element ? target.closest("[data-tooltip]") : null;
    // Only the info button opens a tooltip; it is disabled while HTMX is busy.
    return group?.matches(":disabled") ? null : group;
  }

  function hide() {
    clearTimeout(closeTimer);
    if (current) {
      current.tooltip.hidden = true;
      current.tooltip.removeAttribute("style");
    }
    current = null;
    pinned = false;
    overTooltip = false;
  }

  function position() {
    if (!current) return;
    const { group, tooltip } = current;
    const viewport = window.visualViewport;
    const leftEdge = (viewport?.offsetLeft ?? 0) + 12;
    const topEdge = (viewport?.offsetTop ?? 0) + 12;
    const width = (viewport?.width ?? innerWidth) - 24;
    const height = (viewport?.height ?? innerHeight) - 24;
    const anchor = group.getBoundingClientRect();
    if (!group.isConnected || anchor.bottom < topEdge || anchor.top > topEdge + height) {
      hide();
      return;
    }
    // Use CSSOM for positioning; HTMX excludes style from its settle attributes.
    tooltip.style.maxWidth = `${Math.max(0, width)}px`;
    tooltip.style.maxHeight = `${Math.max(0, height)}px`;
    const box = tooltip.getBoundingClientRect();
    const above = anchor.top - box.height - 8;
    const top = above >= topEdge ? above : anchor.bottom + 8;
    tooltip.style.left = `${Math.max(leftEdge, Math.min(anchor.left + (anchor.width - box.width) / 2, leftEdge + width - box.width))}px`;
    tooltip.style.top = `${Math.max(topEdge, Math.min(top, topEdge + height - box.height))}px`;
  }

  function show(group) {
    if (!group) return;
    clearTimeout(closeTimer);
    if (current?.group !== group) {
      hide();
      const tooltip = document.getElementById(group.dataset.tooltip);
      if (!tooltip) return;
      current = { group, tooltip };
      tooltip.hidden = false;
    }
    position();
  }

  function scheduleClose() {
    clearTimeout(closeTimer);
    // Leave time to cross the small gap between the info button and its tooltip.
    closeTimer = setTimeout(() => {
      if (current && !pinned && !overTooltip && hoveredGroup !== current.group
        && !current.group.contains(document.activeElement)) hide();
    }, 200);
  }

  document.addEventListener("pointerover", (event) => {
    if (event.pointerType === "touch") return;
    if (current?.tooltip.contains(event.target)) {
      overTooltip = true;
      clearTimeout(closeTimer);
      return;
    }
    const group = groupFor(event.target);
    if (group && !group.contains(event.relatedTarget)) {
      hoveredGroup = group;
      show(group);
    }
  });

  document.addEventListener("pointerout", (event) => {
    if (event.pointerType === "touch") return;
    if (current?.tooltip.contains(event.target) && !current.tooltip.contains(event.relatedTarget)) {
      overTooltip = false;
    }
    // HTMX can disable the button while the pointer is still over it.
    const group = event.target instanceof Element ? event.target.closest("[data-tooltip]") : null;
    if (group && !group.contains(event.relatedTarget)) hoveredGroup = null;
    scheduleClose();
  });

  document.addEventListener("focusin", (event) => {
    const group = groupFor(event.target);
    if (group) show(group);
    else {
      pinned = false;
      scheduleClose();
    }
  });
  document.addEventListener("focusout", scheduleClose);

  document.addEventListener("click", (event) => {
    const help = event.target instanceof Element ? event.target.closest(".setting-help") : null;
    if (!help) return;
    const group = groupFor(help);
    if (current?.group === group && pinned) hide();
    else {
      show(group);
      pinned = !!current;
    }
  });

  document.addEventListener("pointerdown", (event) => {
    if (current && !current.group.contains(event.target) && !current.tooltip.contains(event.target)) hide();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && current) {
      event.preventDefault();
      hide();
    }
  });

  // Descriptions live outside the clipped segments, but inside the replaced form.
  // Radios keep aria-describedby for screen readers but no longer open the tooltip.
  document.addEventListener("htmx:beforeSwap", (event) => {
    if (current && event.detail.target.contains(current.group)) hide();
    hoveredGroup = null;
  });
  window.addEventListener("resize", position);
  document.addEventListener("scroll", position, true);
  window.visualViewport?.addEventListener("resize", position);
  window.visualViewport?.addEventListener("scroll", position);

  document.documentElement.classList.add("tooltips-enabled");
})();
