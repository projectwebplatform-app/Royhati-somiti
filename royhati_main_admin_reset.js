(function(){
  if (window.__royhatiMainAdminReset) return;
  window.__royhatiMainAdminReset = true;

  const CFG_KEY = "royhati_reset_security_cfg_v1";
  const DEFAULT_CFG = { code: "ALL RESET", password: "02102026" };

  function getCfg() {
    try {
      const c = JSON.parse(localStorage.getItem(CFG_KEY) || "null");
      return {
        code: String((c && c.code) || DEFAULT_CFG.code).trim(),
        password: String((c && c.password) || DEFAULT_CFG.password).trim()
      };
    } catch (_) {
      return Object.assign({}, DEFAULT_CFG);
    }
  }

  function saveCfg(code, password) {
    const cleanCode = String(code || "").trim();
    const cleanPass = String(password || "").trim();
    if (!cleanCode || !cleanPass) return false;
    localStorage.setItem(CFG_KEY, JSON.stringify({ code: cleanCode, password: cleanPass }));
    return true;
  }

  function isMainAdmin() {
    const roleHints = [
      localStorage.getItem("royhati_admin_role"),
      localStorage.getItem("oikko_admin_role"),
      localStorage.getItem("current_admin_role"),
      sessionStorage.getItem("royhati_admin_role")
    ].join(" ").toLowerCase();

    if (/sub.?admin|সাব.?অ্যাডমিন|সাব.?এডমিন|staff|viewer|readonly/i.test(roleHints)) {
      return false;
    }

    try {
      const u = JSON.parse(localStorage.getItem("royhati_current_user") || localStorage.getItem("oikko_current_user") || "null");
      if (u && typeof u === "object") {
        const r = String(u.role || u.type || u.level || "").toLowerCase();
        if (/sub|সাব|staff|member/i.test(r)) return false;
        if (/main|super|owner|principal|প্রধান|মেইন/i.test(r)) return true;
      }
    } catch (_) {}

    return /true|1|logged|main|admin/i.test(
      String(localStorage.getItem("royhati_admin_logged_in") || localStorage.getItem("oikko_admin_auth") || "true")
    );
  }

  function hideBottomResetButtons() {
    ["royhati_all_reset_btn", "allResetBtn", "clearAllDataBtn"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.setProperty("display", "none", "important");
    });
    document.querySelectorAll("button, a").forEach(el => {
      if (el.closest("#royhati_main_admin_reset_box")) return;
      const t = (el.textContent || "").trim();
      if (/all\s*reset|সমস্ত\s*টেস্ট\s*ডাটা\s*মুছুন|সব\s*ডাটা\s*রিসেট/i.test(t)) {
        el.style.setProperty("display", "none", "important");
      }
    });
  }

  function findAdminHost() {
    const accBox = document.getElementById("adminAccListBox");
    if (accBox) return accBox.closest(".card, .box, .panel, .section, form") || accBox.parentElement || accBox;

    const selectors = [
      '[id*="invite" i]', '[id*="subadmin" i]', '[id*="sub-admin" i]',
      '[id*="approve" i]', '[id*="logout" i]',
      '[class*="invite" i]', '[class*="subadmin" i]', '[class*="logout" i]'
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el && !el.closest("#royhati_main_admin_reset_box")) {
        return el.closest(".card, .box, .panel, .section, form") || el.parentElement || el;
      }
    }
    const btns = [...document.querySelectorAll("button, a")];
    const target = btns.find(b => /লগ\s*আউট|logout|ইনভাইট|invite|অ্যাপ্রুভ|approve/i.test(b.textContent || ""));
    return target ? (target.closest(".card, .box, .panel, .section, form") || target.parentElement) : null;
  }

  window.royhatiUpdateResetSecurity = function() {
    if (!isMainAdmin()) return alert("শুধুমাত্র মেইন অ্যাডমিন এই সেটিংস পরিবর্তন করতে পারবেন।");
    const cfg = getCfg();
    const newCode = prompt("নতুন কনফার্মেশন কোড (বড় হাতের অক্ষরে, যেমন ALL RESET):", cfg.code);
    if (newCode === null) return;
    const newPass = prompt("নতুন রিসেট পাসওয়ার্ড (সমিতির তৈরির পুরো তারিখ, যেমন 02102026):", cfg.password);
    if (newPass === null) return;
    if (!saveCfg(newCode, newPass)) return alert("কোড ও পাসওয়ার্ড খালি রাখা যাবে না।");
    renderPanel();
    alert("অল রিসেট কোড ও পাসওয়ার্ড সফলভাবে আপডেট হয়েছে।");
  };

  window.royhatiExecuteDoubleConfirmReset = function() {
    if (!isMainAdmin()) return alert("শুধুমাত্র মেইন অ্যাডমিন অল রিসেট করতে পারবেন।");
    const cfg = getCfg();

    const step1 = prompt('প্রথম ধাপ: নিশ্চিত করতে ঠিক বড় হাতের লেখায় "' + cfg.code + '" লিখুন:');
    if (step1 === null) return;
    if (step1 !== cfg.code || step1 !== step1.toUpperCase()) {
      return alert('ভুল লেখা! অবশ্যই বড় হাতের "' + cfg.code + '" লিখতে হবে।');
    }

    const step2 = prompt("দ্বিতীয় ধাপ: মেইন অ্যাডমিন রিসেট পাসওয়ার্ড (সমিতির তৈরির পুরো তারিখ) লিখুন:");
    if (step2 === null) return;
    if (step2.trim() !== cfg.password) {
      return alert("ভুল পাসওয়ার্ড! অল রিসেট বাতিল করা হয়েছে।");
    }

    const keepUrl = localStorage.getItem("royhati_firebase_db_url");
    const keepCfg = localStorage.getItem(CFG_KEY);
    localStorage.clear();
    sessionStorage.clear();
    if (keepUrl) localStorage.setItem("royhati_firebase_db_url", keepUrl);
    if (keepCfg) localStorage.setItem(CFG_KEY, keepCfg);

    alert("ডাবল কনফার্মেশন সম্পন্ন হয়েছে। সমস্ত ডাটা রিসেট করা হয়েছে।");
    location.reload();
  };

  function renderPanel() {
    hideBottomResetButtons();
    const existing = document.getElementById("royhati_main_admin_reset_box");
    if (!isMainAdmin()) {
      if (existing) existing.remove();
      return;
    }
    const host = findAdminHost();
    if (!host) return;
    const cfg = getCfg();
    const box = existing || document.createElement("div");
    box.id = "royhati_main_admin_reset_box";
    box.style.cssText = "margin-top:14px;padding:14px;border:2px solid #dc3545;border-radius:12px;background:#fff5f5;";
    box.innerHTML =
      '<div style="font-weight:700;color:#991b1b;margin-bottom:8px;">মেইন অ্যাডমিন সিকিউরিটি ও অল রিসেট (সাব-অ্যাডমিন দেখতে পাবে না)</div>' +
      '<div style="font-size:13px;color:#374151;margin-bottom:10px;">বর্তমান কোড: <strong>' + cfg.code + '</strong> | পাসওয়ার্ড: <strong>সেট করা আছে</strong></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
      '<button type="button" onclick="royhatiExecuteDoubleConfirmReset()" style="padding:10px 14px;border:none;border-radius:8px;background:#dc3545;color:#fff;font-weight:700;cursor:pointer;">ALL RESET (ডাবল কনফার্মেশন)</button>' +
      '<button type="button" onclick="royhatiUpdateResetSecurity()" style="padding:10px 14px;border:none;border-radius:8px;background:#1f2937;color:#fff;font-weight:700;cursor:pointer;">কোড ও পাসওয়ার্ড পরিবর্তন</button>' +
      '</div>';
    if (!existing) host.appendChild(box);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderPanel);
  } else {
    renderPanel();
  }
  setInterval(renderPanel, 700);
})();
