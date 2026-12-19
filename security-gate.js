/* royhati_clean_gate_v4 */
(function(){
  const p = new URLSearchParams(location.search);
  const isMemberShare = /passbook\.html$/i.test(location.pathname) && (p.get("passbook_view") === "1" || Boolean(p.get("pb_member")));
  if (isMemberShare) return;

  function clearStuckCard(){
    try {
      document.documentElement.style.visibility = "visible";
      if (document.body) {
        document.body.style.visibility = "visible";
        const txt = (document.body.innerText || "");
        if (txt.includes("নিরাপত্তা যাচাই") && txt.includes("অনুগ্রহ করে অপেক্ষা করুন") && !document.querySelector("form, input[type='password'], input[type='tel']")) {
          location.reload();
        }
      }
    } catch(e) {}
  }

  function hasSession(){
    try {
      if (window.SecuritySystem && typeof window.SecuritySystem.getActiveSession === "function") {
        const s = window.SecuritySystem.getActiveSession();
        if (s && s.mobile) return true;
      }
    } catch(e) {}
    return false;
  }

  function openGateIfNeeded(){
    clearStuckCard();
    if (hasSession()) return;
    if (typeof window.showGate === "function") {
      try { window.showGate(); } catch(e) {}
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(openGateIfNeeded, 120));
  } else {
    setTimeout(openGateIfNeeded, 120);
  }
  window.addEventListener("load", () => setTimeout(clearStuckCard, 200));
})();
