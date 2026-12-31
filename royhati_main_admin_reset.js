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
    const oldBar = document.getElementById("royhati_cloud_backup_bar");
    if (oldBar) oldBar.remove();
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

  window.royhatiToggleSecurityMenu = function() {
    const menu = document.getElementById("royhati_sec_menu_body");
    if (!menu) return;
    menu.style.display = (menu.style.display === "none" || !menu.style.display) ? "flex" : "none";
  };

  window.royhatiUpdateResetSecurity = function() {
    if (!isMainAdmin()) return alert("অনুমতি নেই।");
    const cfg = getCfg();

    const oldPass = prompt("পুরাতন পাসওয়ার্ড দিন:");
    if (oldPass === null) return;
    if (oldPass.trim() !== cfg.password) {
      return alert("পুরাতন পাসওয়ার্ড সঠিক নয়।");
    }

    const newCode = prompt("নতুন কনফার্মেশন কোড (বড় হাতের অক্ষরে):");
    if (newCode === null) return;
    const cleanCode = newCode.trim();
    if (!cleanCode || cleanCode !== cleanCode.toUpperCase()) {
      return alert("কোড অবশ্যই বড় হাতের অক্ষরে হতে হবে।");
    }

    const newPass = prompt("নতুন পাসওয়ার্ড দিন:");
    if (newPass === null) return;
    const confirmPass = prompt("নতুন পাসওয়ার্ড পুনরায় নিশ্চিত করুন:");
    if (confirmPass === null) return;
    if (!newPass.trim() || newPass.trim() !== confirmPass.trim()) {
      return alert("নতুন পাসওয়ার্ড মিলছে না।");
    }

    if (!saveCfg(cleanCode, newPass.trim())) return alert("সংরক্ষণ করা যায়নি।");
    alert("আপডেট সম্পন্ন হয়েছে।");
  };

  window.royhatiExecuteDoubleConfirmReset = function() {
    if (!isMainAdmin()) return alert("অনুমতি নেই।");
    const cfg = getCfg();

    const step1 = prompt("প্রথম ধাপ — কনফার্মেশন কোড লিখুন:");
    if (step1 === null) return;
    if (step1 !== cfg.code || step1 !== step1.toUpperCase()) {
      return alert("কোড মেলেনি।");
    }

    const step2 = prompt("দ্বিতীয় ধাপ — পাসওয়ার্ড দিন:");
    if (step2 === null) return;
    if (step2.trim() !== cfg.password) {
      return alert("পাসওয়ার্ড মেলেনি।");
    }

    const keepUrl = localStorage.getItem("royhati_firebase_db_url");
    const keepCfg = localStorage.getItem(CFG_KEY);
    localStorage.clear();
    sessionStorage.clear();
    if (keepUrl) localStorage.setItem("royhati_firebase_db_url", keepUrl);
    if (keepCfg) localStorage.setItem(CFG_KEY, keepCfg);

    alert("রিসেট সম্পন্ন হয়েছে।");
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

    const wasOpen = (() => {
      const m = document.getElementById("royhati_sec_menu_body");
      return m ? m.style.display === "flex" : false;
    })();

    const box = existing || document.createElement("div");
    box.id = "royhati_main_admin_reset_box";
    box.style.cssText = "margin-top:10px;padding:8px 10px;border:1px solid #d1d5db;border-radius:10px;background:#f9fafb;";
    box.innerHTML =
      '<button type="button" onclick="royhatiToggleSecurityMenu()" style="width:100%;padding:7px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#111827;font-size:13px;font-weight:700;cursor:pointer;text-align:left;">সিকিউরিটি ও ব্যাকআপ ▾</button>' +
      '<div id="royhati_sec_menu_body" style="display:' + (wasOpen ? "flex" : "none") + ';gap:6px;flex-wrap:wrap;margin-top:8px;">' +
      '<button type="button" onclick="royhatiDownloadBackup()" style="padding:6px 9px;border:none;border-radius:6px;background:#1f7a4c;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">JSON ব্যাকআপ</button>' +
      '<button type="button" onclick="const u=prompt(\'Firebase URL:\',localStorage.getItem(\'royhati_firebase_db_url\')||\'\');if(u)royhatiSetFirebaseUrl(u);" style="padding:6px 9px;border:none;border-radius:6px;background:#0f766e;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">Firebase সিংক</button>' +
      '<button type="button" onclick="royhatiUpdateResetSecurity()" style="padding:6px 9px;border:none;border-radius:6px;background:#1f2937;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">কোড/পাসওয়ার্ড বদল</button>' +
      '<button type="button" onclick="royhatiExecuteDoubleConfirmReset()" style="padding:6px 9px;border:none;border-radius:6px;background:#dc3545;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">ALL RESET</button>' +
      '</div>';
    if (!existing) host.appendChild(box);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderPanel);
  } else {
    renderPanel();
  }
  /* disabled duplicate render loop */
})();
