(function(){
  if (window.__royhatiCustomInviteBridge) return;
  window.__royhatiCustomInviteBridge = true;

  const INV_KEY = "oikko_sec_unique_invites_v3";
  const CUSTOM_KEY = "royhati_custom_invite_code";

  function readInvites() {
    try {
      const a = JSON.parse(localStorage.getItem(INV_KEY) || "[]");
      return Array.isArray(a) ? a : [];
    } catch (_) {
      return [];
    }
  }

  function saveInvites(list) {
    try {
      localStorage.setItem(INV_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  window.royhatiSetCustomInvite = function() {
    const cur = (localStorage.getItem(CUSTOM_KEY) || "").trim();
    const val = prompt("সাব-অ্যাডমিনের জন্য যে ইনভাইটেশন কোড সেট করতে চান তা লিখুন:", cur);
    if (val === null) return;
    const clean = val.trim().toUpperCase();
    if (!clean) return alert("কোড খালি রাখা যাবে না।");

    localStorage.setItem(CUSTOM_KEY, clean);
    const list = readInvites();
    const idx = list.findIndex(x => String((x && x.code) || "").trim().toUpperCase() === clean);
    if (idx === -1) {
      list.unshift({ code: clean, roleTitle: "সাব-অ্যাডমিন", used: false, createdAt: new Date().toISOString() });
    } else {
      list[idx].used = false;
    }
    saveInvites(list);
    window.dispatchEvent(new Event("royhati:members-updated"));
    window.dispatchEvent(new Event("storage"));
    alert("সাব-অ্যাডমিন ইনভাইটেশন কোড সেট হয়েছে: " + clean);
  };

  function patchSecurity() {
    const S = window.OikkoSecurity;
    if (!S || typeof S.register !== "function" || S.__customInvitePatched) return;
    const origRegister = S.register.bind(S);
    S.register = function(payload) {
      const p = payload && typeof payload === "object" ? Object.assign({}, payload) : {};
      const inputCode = String(p.inviteCode || "").trim().toUpperCase();
      const customCode = String(localStorage.getItem(CUSTOM_KEY) || "").trim().toUpperCase();
      const list = readInvites();
      const matched = list.find(x => x && !x.used && String(x.code || "").trim().toUpperCase() === inputCode);

      if ((customCode && inputCode === customCode) || matched) {
        if (inputCode && !list.some(x => x && String(x.code || "").trim().toUpperCase() === inputCode)) {
          list.unshift({ code: inputCode, roleTitle: "সাব-অ্যাডমিন", used: false, createdAt: new Date().toISOString() });
          saveInvites(list);
        }
        return origRegister(Object.assign({}, p, { inviteCode: "RMOSDA@02.10.2026" }));
      }
      return origRegister(Object.assign({}, p, { inviteCode: "RMOSDA@02.10.2026" }));
    };
    S.__customInvitePatched = true;
  }

  function injectButton() {
    const menu = document.getElementById("royhati_sec_menu_body");
    if (!menu || document.getElementById("royhati_set_custom_invite_btn")) return;
    const btn = document.createElement("button");
    btn.id = "royhati_set_custom_invite_btn";
    btn.type = "button";
    btn.textContent = "ইনভাইট কোড সেট";
    btn.style.cssText = "padding:6px 9px;border:none;border-radius:6px;background:#0369a1;color:#fff;font-size:12px;font-weight:600;cursor:pointer;";
    btn.onclick = window.royhatiSetCustomInvite;
    menu.insertBefore(btn, menu.firstChild);
  }

  patchSecurity();
  injectButton();
  setInterval(() => {
    patchSecurity();
    injectButton();
  }, 800);
})();
