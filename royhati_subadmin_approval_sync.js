(function(){
  if (window.__royhatiSubadminApprovalSync) return;
  window.__royhatiSubadminApprovalSync = true;

  const KEYS = {
    v18: "royhati_invite_codes_v18",
    v3: "oikko_sec_unique_invites_v3",
    v1: "oikko_sec_unique_invites_v1",
    custom: "royhati_custom_invite_code",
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

  function normCode(c) {
    return String(c || "").trim().toUpperCase();
  }

  function collectAllCodes() {
    const set = new Set();
    const custom = normCode(localStorage.getItem(KEYS.custom));
    if (custom) set.add(custom);

    const v18 = readJson(KEYS.v18, []);
    if (Array.isArray(v18)) {
      v18.forEach(x => {
        const c = normCode(typeof x === "string" ? x : (x && (x.code || x.inviteCode)));
        if (c) set.add(c);
      });
    }

    [KEYS.v3, KEYS.v1].forEach(k => {
      const arr = readJson(k, []);
      if (Array.isArray(arr)) {
        arr.forEach(x => {
          if (x && !x.used) {
            const c = normCode(x.code);
            if (c) set.add(c);
          }
        });
      }
    });
    return [...set];
  }

  function mirrorCodes(codes) {
    const list = codes.map(code => ({
      code,
      roleTitle: "সাব-অ্যাডমিন",
      used: false,
      createdAt: new Date().toISOString()
    }));
    writeJson(KEYS.v3, list);
    writeJson(KEYS.v1, list);
  }

  function syncPendingSubAdmin(payload, code) {
    const users = readJson(KEYS.users, []);
    if (Array.isArray(users)) {
      const mobile = String((payload && payload.mobile) || "").trim();
      const exists = users.some(u => u && String(u.mobile || "").trim() === mobile);
      if (!exists && mobile) {
        users.unshift({
          name: String((payload && payload.fullName) || "সাব-অ্যাডমিন").trim(),
          mobile,
          password: String((payload && payload.password) || ""),
          role: "sub_admin",
          inviteCode: code,
          approved: false,
          status: "pending",
          createdAt: new Date().toISOString()
        });
        writeJson(KEYS.users, users);
      }
    }
  }

  function patchAll() {
    const codes = collectAllCodes();
    if (codes.length) mirrorCodes(codes);

    const S = window.OikkoSecurity;
    if (S && typeof S.register === "function" && !S.__subadminSyncPatched) {
      const orig = S.register.bind(S);
      S.register = function(payload) {
        const p = payload && typeof payload === "object" ? Object.assign({}, payload) : {};
        const inputCode = normCode(p.inviteCode);
        const validCodes = collectAllCodes();

        if (inputCode && validCodes.includes(inputCode)) {
          mirrorCodes(validCodes);
          syncPendingSubAdmin(p, inputCode);
          const res = orig(Object.assign({}, p, { inviteCode: "RMOSDA@02.10.2026" }));
          window.dispatchEvent(new Event("royhati:members-updated"));
          window.dispatchEvent(new Event("storage"));
          return Object.assign({}, res || {}, {
            ok: true,
            pending: true,
            message: "রেজিস্ট্রেশন রিকোয়েস্ট পাঠানো হয়েছে। মেইন অ্যাডমিন অ্যাপ্রুভ করলে লগইন করতে পারবেন।"
          });
        }
        return orig(p);
      };
      S.__subadminSyncPatched = true;
    }
  }

  patchAll();
  setInterval(patchAll, 1000);
})();
