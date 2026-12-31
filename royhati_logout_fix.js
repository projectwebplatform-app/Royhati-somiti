(function(){
  if (window.__royhatiLogoutFix) return;
  window.__royhatiLogoutFix = true;

  function injectRedLogoutInPanel() {
    const box = document.getElementById("box40");
    if (!box || document.getElementById("royhati_panel_red_logout_btn")) return;
    const redBtn = document.createElement("button");
    redBtn.id = "royhati_panel_red_logout_btn";
    redBtn.type = "button";
    redBtn.textContent = "লগআউট করুন";
    redBtn.style.cssText = "background:#c62828;color:#fff;border:none;border-radius:8px;padding:8px 14px;font-weight:700;cursor:pointer;margin-left:8px;";
    redBtn.onclick = function(ev) {
      ev.preventDefault();
      ev.stopPropagation();
      executeActualLogout();
    };
    box.appendChild(redBtn);
  }
  function openAdminControlPanel() {
    if (typeof window.openPanel === "function") {
      try {
        window.openPanel();
        setTimeout(injectRedLogoutInPanel, 60);
        return;
      } catch (_) {}
    }
    const panel = document.getElementById("adminPanel") || document.querySelector("[data-admin-panel]");
    if (panel) {
      panel.style.display = "block";
    }
  }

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
      if (typeof window.__mountAuthGate === "function") {
        window.__mountAuthGate();
      }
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
    const txt = (btn.textContent || "").replace(/\s+/g, " ").trim();
    if (btn.id === "royhati_admin_logout_btn" || txt === "অ্যাডমিন লগআউট") {
      e.preventDefault();
      e.stopImmediatePropagation();
      openAdminControlPanel();
    }
  }, true);
})();
