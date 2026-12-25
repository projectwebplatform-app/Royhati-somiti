(function(){
  if (window.__royhatiMenuStableFix) return;
  window.__royhatiMenuStableFix = true;

  function stabilizeMenu() {
    const menu = document.getElementById("royhati_sec_menu_body");
    if (!menu) return;
    menu.style.setProperty("transition", "none", "important");
    menu.style.setProperty("animation", "none", "important");
    const isOpen = menu.getAttribute("data-open") === "1" || menu.dataset.royhatiOpen === "1";
    if (isOpen) {
      menu.style.setProperty("display", "flex", "important");
      menu.style.setProperty("visibility", "visible", "important");
      menu.style.setProperty("opacity", "1", "important");
    }
  }

  document.addEventListener("click", function(e) {
    const btn = e.target && e.target.closest("button, a");
    if (!btn) return;
    const txt = (btn.textContent || "").replace(/\s+/g, " ").trim();
    if (txt.includes("সিকিউরিটি ও ব্যাকআপ")) {
      const menu = document.getElementById("royhati_sec_menu_body");
      if (!menu) return;
      const cur = menu.dataset.royhatiOpen === "1";
      const next = !cur;
      menu.dataset.royhatiOpen = next ? "1" : "0";
      menu.style.setProperty("display", next ? "flex" : "none", "important");
      menu.style.setProperty("visibility", next ? "visible" : "hidden", "important");
      menu.style.setProperty("opacity", next ? "1" : "0", "important");
    }
  }, true);

  const obs = new MutationObserver(stabilizeMenu);
  obs.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class"] });
})();
