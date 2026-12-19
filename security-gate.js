/* royhati_strict_tab_gate_v2 */
(function(){
  const p = new URLSearchParams(location.search);
  const isMemberShare = /passbook\.html$/i.test(location.pathname) && (p.get("passbook_view") === "1" || Boolean(p.get("pb_member")));
  if (isMemberShare) return; // সদস্যের রিড-অনলি পাসবুক লিংক ব্যতিক্রম

  // শুধুমাত্র এই ট্যাবে ভেরিফাইড সেশন থাকলেই ঢুকতে পারবে; লিংক কপি করে নতুন ট্যাবে পেস্ট করলে আটকে দেবে
  const TAB_KEY = "royhati_verified_tab_session";
  const hasTabSession = sessionStorage.getItem(TAB_KEY) === "ACTIVE";

  // অ্যাডমিন বা সাব-অ্যাডমিন ভ্যালিড সেশন চেক
  let validUser = false;
  try {
    if (window.SecuritySystem && typeof window.SecuritySystem.getActiveSession === "function") {
      const s = window.SecuritySystem.getActiveSession();
      if (s && s.mobile && (s.role === "owner" || s.role === "admin" || s.status === "approved" || s.approved === true)) {
        validUser = true;
      }
    }
  } catch(e) {}

  if (!hasTabSession || !validUser) {
    // নতুন ট্যাবে পেস্ট করলে আগের অটো-লগইন ক্লিয়ার করে গেট দেখাবে
    sessionStorage.removeItem(TAB_KEY);
    document.documentElement.style.visibility = "hidden";
    const forceShowGate = () => {
      document.documentElement.style.visibility = "visible";
      if (typeof window.showGate === "function") {
        window.showGate();
      } else {
        // gate_ui.js লোড না হওয়া পর্যন্ত বডি লুকিয়ে রাখা
        document.body.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;min-height:100vh;font-family:sans-serif;background:#f4f7f5;"><div style="background:#fff;padding:24px;border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,0.1);text-align:center;"><h3>নিরাপত্তা যাচাই</h3><p>অনুগ্রহ করে অপেক্ষা করুন...</p></div></div>';
        setTimeout(() => { if (typeof window.showGate === "function") window.showGate(); else location.reload(); }, 400);
      }
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", forceShowGate);
    else forceShowGate();
  }
})();
