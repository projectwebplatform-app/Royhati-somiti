/* royhati_stable_gate_v3 */
(function(){
  const p = new URLSearchParams(location.search);
  const isMemberShare = /passbook\.html$/i.test(location.pathname) && (p.get("passbook_view") === "1" || Boolean(p.get("pb_member")));
  if (isMemberShare) return;

  function isLoggedIn() {
    try {
      if (window.SecuritySystem && typeof window.SecuritySystem.getActiveSession === "function") {
        const s = window.SecuritySystem.getActiveSession();
        if (s && s.mobile) return true;
      }
    } catch(e) {}
    try {
      if (localStorage.getItem("oikko_active_session") || sessionStorage.getItem("royhati_verified_tab_session") === "ACTIVE") {
        return true;
      }
    } catch(e) {}
    return false;
  }

  function checkAndGate() {
    if (isLoggedIn()) return;
    if (typeof window.showGate === "function") {
      try { window.showGate(); } catch(e) {}
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(checkAndGate, 50));
  } else {
    setTimeout(checkAndGate, 50);
  }
})();
