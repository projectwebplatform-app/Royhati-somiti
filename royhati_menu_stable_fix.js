(function(){
  if (window.__royhatiMenuStableFix) return;
  window.__royhatiMenuStableFix = true;

  function cleanupExtras() {
    document.querySelectorAll("button, a").forEach(el => {
      if (el.id === "royhati_admin_logout_btn" || el.id === "royhati_sec_toggle_btn" || el.id === "out40") return;
      const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
      const cs = getComputedStyle(el);
      if (txt === "অ্যাডমিন লগআউট" && cs.position === "fixed") {
        el.style.setProperty("display", "none", "important");
      }
    });
  }

  function ensureCleanBar() {
    const modulesWrap = document.querySelector(".modules-list, .dashboard-modules, #modulesList") || document.body;
    let bar = document.getElementById("royhati_bottom_action_bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "royhati_bottom_action_bar";
      bar.style.cssText = "display:flex;flex-direction:column;gap:10px;margin:16px auto 24px;max-width:680px;padding:12px;background:#f4fbf7;border:1px solid #cce7d8;border-radius:16px;position:relative;z-index:20;";
      if (modulesWrap && modulesWrap.parentElement) {
        modulesWrap.parentElement.insertBefore(bar, modulesWrap.nextSibling);
      } else {
        document.body.appendChild(bar);
      }
    }

    const secBtn = document.getElementById("royhati_sec_toggle_btn") || Object.assign(document.createElement("button"), {
      id: "royhati_sec_toggle_btn",
      type: "button",
      textContent: "সিকিউরিটি ও ব্যাকআপ ▾"
    });
    secBtn.style.cssText = "background:#0b5d3b;color:#fff;border:none;border-radius:12px;padding:12px 14px;font-weight:700;cursor:pointer;width:100%;";

    const logoutBtn = document.getElementById("royhati_admin_logout_btn") || Object.assign(document.createElement("button"), {
      id: "royhati_admin_logout_btn",
      type: "button",
      textContent: "অ্যাডমিন লগআউট"
    });
    logoutBtn.style.cssText = "background:#0b5d3b;color:#fff;border:none;border-radius:12px;padding:11px 14px;font-weight:600;cursor:pointer;width:100%;";

    let menu = document.getElementById("royhati_sec_menu_body");
    if (!menu) {
      menu = document.createElement("div");
      menu.id = "royhati_sec_menu_body";
      menu.style.cssText = "display:none;flex-wrap:wrap;gap:8px;padding:12px;background:#0d2b21;border-radius:12px;border:1px solid #1f6f50;";
      menu.innerHTML = [
        '<button type="button" id="royhati_json_backup_btn" style="background:#1b5e20;color:#fff;border:none;border-radius:8px;padding:9px 12px;font-weight:600;cursor:pointer;">JSON ব্যাকআপ</button>',
        '<button type="button" id="royhati_firebase_sync_btn" style="background:#00695c;color:#fff;border:none;border-radius:8px;padding:9px 12px;font-weight:600;cursor:pointer;">Firebase সিংক</button>',
        '<button type="button" id="royhati_pass_change_btn" style="background:#263238;color:#fff;border:none;border-radius:8px;padding:9px 12px;font-weight:600;cursor:pointer;">কোড/পাসওয়ার্ড বদল</button>',
        '<button type="button" id="royhati_all_reset_trigger" style="background:#b71c1c;color:#fff;border:none;border-radius:8px;padding:9px 12px;font-weight:600;cursor:pointer;">ALL RESET</button>'
      ].join("");
    }

    bar.innerHTML = "";
    bar.appendChild(secBtn);
    bar.appendChild(menu);
    bar.appendChild(logoutBtn);

    secBtn.onclick = function(e) {
      e.preventDefault();
      menu.style.display = menu.style.display === "flex" ? "none" : "flex";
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

    cleanupExtras();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureCleanBar);
  } else {
    ensureCleanBar();
  }
})();
