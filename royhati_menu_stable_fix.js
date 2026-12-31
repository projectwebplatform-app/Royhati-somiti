(function(){
  if (window.__royhatiMenuStableFix) return;
  window.__royhatiMenuStableFix = true;

  function hideDuplicates() {
    const bar = document.getElementById("royhati_bottom_action_bar");
    document.querySelectorAll("button, a, div").forEach(el => {
      if (bar && bar.contains(el)) return;
      const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
      const isRedLogout = el.tagName === "BUTTON" && txt === "অ্যাডমিন লগআউট" && el.id !== "royhati_admin_logout_btn";
      const isFloatingLogout = el.tagName === "BUTTON" && txt === "অ্যাডমিন লগআউট" && getComputedStyle(el).position === "fixed";
      if (isRedLogout || isFloatingLogout) el.style.setProperty("display", "none", "important");

      const isLegacyCard = el.tagName === "DIV" && txt === "সিকিউরিটি ও ব্যাকআপ ▾" && el.children.length === 0 && el.offsetHeight < 90;
      if (isLegacyCard && el.parentElement && !el.parentElement.id) {
        el.parentElement.style.setProperty("display", "none", "important");
      }
    });
  }

  function ensureFooterBar() {
    const modulesWrap = document.querySelector(".modules-list, .dashboard-modules, #modulesList") || document.body;
    let bar = document.getElementById("royhati_bottom_action_bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "royhati_bottom_action_bar";
      bar.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:12px;margin:16px auto 14px;max-width:680px;padding:12px;background:#f4fbf7;border:1px solid #cce7d8;border-radius:16px;box-shadow:0 6px 18px rgba(0,0,0,0.08);position:relative;z-index:20;";
      if (modulesWrap && modulesWrap.parentElement) {
        modulesWrap.parentElement.insertBefore(bar, modulesWrap.nextSibling);
      } else {
        document.body.appendChild(bar);
      }
    }

    let secBtn = document.getElementById("royhati_sec_toggle_btn");
    if (!secBtn) {
      secBtn = document.createElement("button");
      secBtn.id = "royhati_sec_toggle_btn";
      secBtn.type = "button";
      secBtn.textContent = "সিকিউরিটি ও ব্যাকআপ ▾";
      secBtn.style.cssText = "background:#0b5d3b;color:#fff;border:none;border-radius:12px;padding:12px 14px;font-weight:700;cursor:pointer;flex:1;";
    }

    let logoutBtn = document.getElementById("royhati_admin_logout_btn");
    if (!logoutBtn) {
      logoutBtn = document.createElement("button");
      logoutBtn.id = "royhati_admin_logout_btn";
      logoutBtn.type = "button";
      logoutBtn.textContent = "অ্যাডমিন লগআউট";
      logoutBtn.style.cssText = "background:#0b5d3b;color:#fff;border:none;border-radius:12px;padding:12px 16px;font-weight:700;cursor:pointer;flex:1;max-width:240px;";
    }

    bar.innerHTML = "";
    bar.appendChild(secBtn);
    bar.appendChild(logoutBtn);

    let menu = document.getElementById("royhati_sec_menu_body");
    if (!menu) {
      menu = document.createElement("div");
      menu.id = "royhati_sec_menu_body";
      menu.style.cssText = "display:none;flex-wrap:wrap;gap:8px;max-width:680px;margin:0 auto 24px;padding:12px;background:#0d2b21;border-radius:12px;border:1px solid #1f6f50;";
      menu.innerHTML = [
        '<button type="button" id="royhati_json_backup_btn" style="background:#1b5e20;color:#fff;border:none;border-radius:8px;padding:9px 12px;font-weight:600;cursor:pointer;">JSON ব্যাকআপ</button>',
        '<button type="button" id="royhati_firebase_sync_btn" style="background:#00695c;color:#fff;border:none;border-radius:8px;padding:9px 12px;font-weight:600;cursor:pointer;">Firebase সিংক</button>',
        '<button type="button" id="royhati_pass_change_btn" style="background:#263238;color:#fff;border:none;border-radius:8px;padding:9px 12px;font-weight:600;cursor:pointer;">কোড/পাসওয়ার্ড বদল</button>',
        '<button type="button" id="royhati_all_reset_trigger" style="background:#b71c1c;color:#fff;border:none;border-radius:8px;padding:9px 12px;font-weight:600;cursor:pointer;">ALL RESET</button>'
      ].join("");
      bar.insertAdjacentElement("afterend", menu);
    }

    menu.querySelectorAll("button").forEach(b => {
      if ((b.textContent || "").trim() === "ইনভাইট কোড সেট") b.remove();
    });

    secBtn.onclick = function(e) {
      e.preventDefault();
      const open = menu.style.display === "flex";
      menu.style.display = open ? "none" : "flex";
    };

    const jsonBtn = document.getElementById("royhati_json_backup_btn");
    if (jsonBtn) {
      jsonBtn.onclick = function() {
        const dump = {};
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.startsWith("royhati_") || k.startsWith("oikko_"))) dump[k] = localStorage.getItem(k);
        }
        const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "royhati-backup-" + new Date().toISOString().slice(0, 10) + ".json";
        a.click();
      };
    }

    const fbBtn = document.getElementById("royhati_firebase_sync_btn");
    if (fbBtn) {
      fbBtn.onclick = function() {
        window.dispatchEvent(new Event("royhati:members-updated"));
        window.dispatchEvent(new Event("storage"));
        alert("Firebase সিংক ট্রিগার করা হয়েছে।");
      };
    }

    const passBtn = document.getElementById("royhati_pass_change_btn");
    if (passBtn) {
      passBtn.onclick = function() {
        if (typeof window.royhatiUpdateResetSecurity === "function") window.royhatiUpdateResetSecurity();
        else if (typeof window.openPanel === "function") window.openPanel();
      };
    }

    const resetBtn = document.getElementById("royhati_all_reset_trigger");
    if (resetBtn) {
      resetBtn.onclick = function() {
        if (typeof window.royhatiExecuteDoubleConfirmReset === "function") window.royhatiExecuteDoubleConfirmReset();
        else {
          const el = document.getElementById("royhati_all_reset_btn");
          if (el) el.click();
        }
      };
    }

    hideDuplicates();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureFooterBar);
  } else {
    ensureFooterBar();
  }
})();
