(function(){
  if (window.__royhatiMenuStableFix) return;
  window.__royhatiMenuStableFix = true;

  let busy = false;

  function cleanMenuButtons(menu) {
    if (!menu) return;
    const invBtn = document.getElementById("royhati_set_custom_invite_btn");
    if (invBtn) invBtn.remove();
    menu.querySelectorAll("button").forEach(b => {
      if ((b.textContent || "").trim() === "ইনভাইট কোড সেট") b.remove();
    });
  }

  function applyState(menu) {
    if (!menu || busy) return;
    busy = true;
    try {
      cleanMenuButtons(menu);
      const isOpen = menu.dataset.royhatiOpen === "1";
      menu.style.transition = "none";
      menu.style.animation = "none";
      menu.style.display = isOpen ? "flex" : "none";
      menu.style.visibility = isOpen ? "visible" : "hidden";
      menu.style.opacity = isOpen ? "1" : "0";
      menu.style.flexWrap = "wrap";
      menu.style.gap = "6px";
    } finally {
      setTimeout(() => { busy = false; }, 30);
    }
  }

  document.addEventListener("click", function(e) {
    const target = e.target && e.target.closest("button, a");
    if (!target) return;
    const txt = (target.textContent || "").replace(/\s+/g, " ").trim();

    if (txt.includes("সিকিউরিটি ও ব্যাকআপ")) {
      const menu = document.getElementById("royhati_sec_menu_body");
      if (!menu) return;
      const next = menu.dataset.royhatiOpen !== "1";
      menu.dataset.royhatiOpen = next ? "1" : "0";
      applyState(menu);
    }
  }, true);

  const menu = document.getElementById("royhati_sec_menu_body");
  if (menu) applyState(menu);

  const obs = new MutationObserver(() => {
    const m = document.getElementById("royhati_sec_menu_body");
    if (m) applyState(m);
  });
  obs.observe(document.documentElement, { childList: true, subtree: true });
})();
