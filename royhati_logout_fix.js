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

  window.__royhatiExecuteActualLogout = executeActualLogout;

  document.addEventListener("click", function(e) {
    const btn = e.target && e.target.closest("button, a");
    if (!btn) return;
    if (btn.id === "out40" || btn.id === "royhati_panel_logout_red") {
      e.preventDefault();
      e.stopImmediatePropagation();
      executeActualLogout();
    }
  }, true);
})();
