(function(){
  if (window.__royhatiLogoutFix) return;
  window.__royhatiLogoutFix = true;

  function performCleanLogout() {
    try {
      if (window.OikkoSecurity && typeof window.OikkoSecurity.logout === "function") {
        window.OikkoSecurity.logout();
      }
    } catch (_) {}
    try {
      ["oikko_sec_session_v1", "oikko_active_session", "royhati_session_v1", "royhati_current_admin"].forEach(k => {
        localStorage.removeItem(k);
      });
      sessionStorage.removeItem("oikko_sec_session_v1");
      sessionStorage.removeItem("royhati_session_v1");
    } catch (_) {}
    if (typeof window.__mountAuthGate === "function") {
      try {
        document.documentElement.classList.add("oikko-auth-locked");
        window.__mountAuthGate();
      } catch (_) {}
    }
  }

  document.addEventListener("click", function(e) {
    const btn = e.target && e.target.closest("button, a");
    if (!btn) return;
    const txt = (btn.textContent || "").trim();
    if (txt === "অ্যাডমিন লগআউট" || txt === "লগআউট করুন") {
      e.preventDefault();
      e.stopImmediatePropagation();
      performCleanLogout();
    }
  }, true);
})();
