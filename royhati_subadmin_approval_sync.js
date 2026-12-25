(function(){
  if (window.__royhatiSubadminApprovalSync) return;
  window.__royhatiSubadminApprovalSync = true;

  const KEYS = {
    users: "royhati_users_v1",
    admins: "oikko_sec_admins_v1",
    devices: "oikko_sec_devices_v1"
  };

  function readJson(k, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(k) || "null");
      return v !== null ? v : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (_) {}
  }

  function hideInviteUi() {
    document.querySelectorAll("input, label, div, section").forEach(el => {
      const txt = (el.textContent || "").trim();
      const ph = (el.getAttribute && el.getAttribute("placeholder")) || "";
      if (/ইনভাইটেশন কোড|সাব-অ্যাডমিন ইনভাইটেশন কোড|SUB2026/i.test(txt) || /SUB2026|ইনভাইট/i.test(ph)) {
        if (el.tagName === "INPUT" || el.tagName === "LABEL") {
          const wrap = el.closest("div") || el;
          if (wrap && wrap.querySelectorAll("input").length <= 1) wrap.style.display = "none";
        }
      }
    });
    const customBtn = document.getElementById("royhati_set_custom_invite_btn");
    if (customBtn) customBtn.style.display = "none";
  }

  function syncPendingSubAdmin(payload) {
    const mobile = String((payload && payload.mobile) || "").trim();
    const name = String((payload && payload.fullName) || "সাব-অ্যাডমিন").trim();
    const password = String((payload && payload.password) || "");
    if (!mobile) return;

    const users = readJson(KEYS.users, []);
    if (Array.isArray(users) && !users.some(u => u && String(u.mobile || "").trim() === mobile)) {
      users.unshift({
        name,
        mobile,
        password,
        role: "sub_admin",
        approved: false,
        status: "pending",
        createdAt: new Date().toISOString()
      });
      writeJson(KEYS.users, users);
    }
  }

  function patchAll() {
    hideInviteUi();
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
  setInterval(patchAll, 800);
})();

(function(){
  function forceHideInviteBox() {
    document.querySelectorAll("div, section, form, fieldset").forEach(box => {
      if (box.id === "royhati_sec_menu_body") return;
      const t = (box.textContent || "");
      if (t.includes("সাব-অ্যাডমিন ইনভাইটেশন কোড") && t.includes("যুক্ত করুন") && box.querySelectorAll("button").length <= 8) {
        box.style.setProperty("display", "none", "important");
      }
    });
    const inv40 = document.getElementById("inv40");
    const invList40 = document.getElementById("invList40");
    if (inv40 && inv40.parentElement) inv40.parentElement.style.setProperty("display", "none", "important");
    if (invList40) invList40.style.setProperty("display", "none", "important");
  }
  forceHideInviteBox();
  setInterval(forceHideInviteBox, 500);
})();
