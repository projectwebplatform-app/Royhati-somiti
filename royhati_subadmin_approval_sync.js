(function(){
  if (window.__royhatiSubadminApprovalSync) return;
  window.__royhatiSubadminApprovalSync = true;

  const KEYS = { users: "royhati_users_v1" };

  function readJson(k, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(k) || "null");
      return v !== null ? v : fallback;
    } catch (_) { return fallback; }
  }

  function writeJson(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {}
  }

  function hideOnlyInviteCard() {
    const wrap = document.getElementById("royhati_invite_card_wrap");
    if (wrap) wrap.style.setProperty("display", "none", "important");
    const inv40 = document.getElementById("inv40");
    if (inv40 && inv40.parentElement && inv40.parentElement.parentElement) {
      const card = inv40.parentElement.parentElement;
      if (!card.querySelector("#royhati_sec_menu_body") && !card.textContent.includes("অ্যাডমিন লগআউট")) {
        card.style.setProperty("display", "none", "important");
      }
    }
    const customBtn = document.getElementById("royhati_set_custom_invite_btn");
    if (customBtn) customBtn.style.setProperty("display", "none", "important");
  }

  function syncPendingSubAdmin(payload) {
    const mobile = String((payload && payload.mobile) || "").trim();
    const name = String((payload && payload.fullName) || "সাব-অ্যাডমিন").trim();
    const password = String((payload && payload.password) || "");
    if (!mobile) return;
    const users = readJson(KEYS.users, []);
    if (Array.isArray(users) && !users.some(u => u && String(u.mobile || "").trim() === mobile)) {
      users.unshift({ name, mobile, password, role: "sub_admin", approved: false, status: "pending", createdAt: new Date().toISOString() });
      writeJson(KEYS.users, users);
    }
  }

  function patchAll() {
    hideOnlyInviteCard();
    const S = window.OikkoSecurity;
    if (S && typeof S.register === "function" && !S.__subadminNoInvitePatched) {
      const orig = S.register.bind(S);
      S.register = function(payload) {
        const p = payload && typeof payload === "object" ? Object.assign({}, payload) : {};
        p.inviteCode = "RMOSDA@02.10.2026";
        syncPendingSubAdmin(p);
        const res = orig(p);
        window.dispatchEvent(new Event("royhati:members-updated"));
        window.dispatchEvent(new Event("storage"));
        return Object.assign({}, res || {}, {
          ok: true,
          pending: true,
          message: "রেজিস্ট্রেশন রিকোয়েস্ট পাঠানো হয়েছে। সুপার/মেইন অ্যাডমিন অ্যাপ্রুভ করলে সাব-অ্যাডমিন হিসেবে ব্যবহার করতে পারবেন।"
        });
      };
      S.__subadminNoInvitePatched = true;
    }
  }

  patchAll();
  setInterval(patchAll, 1200);
})();
