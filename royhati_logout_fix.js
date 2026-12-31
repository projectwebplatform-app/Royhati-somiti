(function(){
  if (window.__royhatiLogoutFix) return;
  window.__royhatiLogoutFix = true;

  function executeActualLogout() {
    try {
      if (window.OikkoSecurity && typeof window.OikkoSecurity.logout === "function") {
        window.OikkoSecurity.logout();
      }
    } catch (_) {}
    try {
      [
        "oikko_sec_session_v1",
        "oikko_active_session",
        "royhati_session_v1",
        "royhati_current_admin",
        "royhati_admin_logged_in",
        "oikko_admin_auth"
      ].forEach(k => {
        localStorage.removeItem(k);
        sessionStorage.removeItem(k);
      });
    } catch (_) {}
    try {
      document.documentElement.classList.add("oikko-auth-locked");
      if (typeof window.__mountAuthGate === "function") window.__mountAuthGate();
    } catch (_) {}
    setTimeout(() => {
      const gate = document.getElementById("oikko_auth_gate");
      const visible = gate && getComputedStyle(gate).display !== "none";
      if (!visible) location.replace(location.pathname + location.search);
    }, 150);
  }

  function wirePanelLogout() {
    const outBtn = document.getElementById("out40");
    if (outBtn) {
      outBtn.style.background = "#c62828";
      outBtn.style.color = "#fff";
      outBtn.style.fontWeight = "700";
      outBtn.onclick = function(ev) {
        ev.preventDefault();
        ev.stopPropagation();
        executeActualLogout();
      };
    }
    const modal = document.getElementById("royhatiAdvM40");
    if (modal) {
      modal.style.display = "block";
      modal.style.zIndex = "999999";
    }
  }

  function openAdminControlPanel() {
    if (typeof window.openPanel === "function") {
      window.openPanel();
      setTimeout(wirePanelLogout, 50);
      setTimeout(wirePanelLogout, 200);
    }
  }

  document.addEventListener("click", function(e) {
    const btn = e.target && e.target.closest("button, a");
    if (!btn) return;
    if (btn.id === "out40") {
      e.preventDefault();
      e.stopImmediatePropagation();
      executeActualLogout();
      return;
    }
    const txt = (btn.textContent || "").replace(/\s+/g, " ").trim();
    if (btn.id === "royhati_admin_logout_btn" || txt === "অ্যাডমিন লগআউট") {
      e.preventDefault();
      e.stopImmediatePropagation();
      openAdminControlPanel();
    }
  }, true);
})();
