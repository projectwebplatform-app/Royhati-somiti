/* ROYHATI_PASSBOOK_DIRECT_VIEW_V40 */
if (!/passbook\.html|[?&](member|roll|id|code|passbook)=/i.test((location.pathname||"") + (location.search||""))) {
(function(){
  const S = window.OikkoSecurity;
  if (!S) return;
  function sync(){
    const sess = S.getActiveSession();
    if (sess){
      const g = document.getElementById("secGateBox"); if (g) g.remove();
      if (window.__mountOwnerBar) window.__mountOwnerBar(sess, sync);
    } else {
      const b = document.getElementById("secBarBtn"); if (b) b.remove();
      const d = document.getElementById("secDrawer"); if (d) d.remove();
      if (window.__mountAuthGate) window.__mountAuthGate(sync);
    }
  }
  window.addEventListener("load", sync);
  setInterval(sync, 1500);
})();

}
