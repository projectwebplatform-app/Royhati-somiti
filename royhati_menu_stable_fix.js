(function(){
  if (window.__royhatiMenuStableFix) return;
  window.__royhatiMenuStableFix = true;

  function getUsersSafe() {
    try {
      if (typeof window.loadUsers === "function") return window.loadUsers() || [];
      for (const k of ["royhati_users_v1", "oikko_users_v1", "royhati_subadmins"]) {
        const raw = localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed;
        }
      }
    } catch (_) {}
    return [];
  }

  function saveUsersSafe(list) {
    try {
      if (typeof window.saveUsers === "function") {
        window.saveUsers(list);
        return;
      }
      localStorage.setItem("royhati_users_v1", JSON.stringify(list));
      window.dispatchEvent(new Event("royhati:members-updated"));
    } catch (_) {}
  }

  function renderSubadminList(container) {
    if (!container) return;
    const users = getUsersSafe();
    if (!users.length) {
      container.innerHTML = '<div style="color:#cfe8dc;font-size:13px;">কোনো সাব-অ্যাডমিন অনুরোধ বা তালিকা পাওয়া যায়নি।</div>';
      return;
    }
    container.innerHTML = users.map((u, idx) => {
      const name = (u && (u.name || u.mobile || u.phone)) || ("সদস্য #" + (idx + 1));
      const phone = (u && (u.mobile || u.phone)) || "";
      const approved = !!(u && (u.approved === true || u.status === "approved"));
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;margin-top:6px;background:#082018;border:1px solid #1f6f50;border-radius:8px;color:#fff;font-size:13px;">
          <div><strong>${name}</strong> ${phone ? "(" + phone + ")" : ""} — <span style="color:${approved ? "#6ee7b7" : "#fbbf24"};">${approved ? "অনুমোদিত" : "পেন্ডিং"}</span></div>
          <div style="display:flex;gap:6px;">
            <button type="button" data-act="approve" data-idx="${idx}" style="background:#15803d;color:#fff;border:none;border-radius:6px;padding:5px 9px;cursor:pointer;">অনুমোদন</button>
            <button type="button" data-act="remove" data-idx="${idx}" style="background:#991b1b;color:#fff;border:none;border-radius:6px;padding:5px 9px;cursor:pointer;">বাতিল</button>
          </div>
        </div>`;
    }).join("");

    container.querySelectorAll("button[data-act]").forEach(btn => {
      btn.onclick = function() {
        const idx = Number(btn.dataset.idx);
        const list = getUsersSafe();
        if (!list[idx]) return;
        if (btn.dataset.act === "approve") {
          list[idx].approved = true;
          list[idx].status = "approved";
        } else {
          list.splice(idx, 1);
        }
        saveUsersSafe(list);
        renderSubadminList(container);
      };
    });
  }

  function cleanupExtras() {
    document.querySelectorAll("button, a").forEach(el => {
      if (el.closest("#royhati_bottom_action_bar") || el.id === "out40") return;
      const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
      const cs = getComputedStyle(el);
      if (txt === "অ্যাডমিন লগআউট" && cs.position === "fixed") {
        el.style.setProperty("display", "none", "important");
      }
      if (txt.includes("সিকিউরিটি ও ব্যাকআপ") && el.tagName === "BUTTON") {
        el.style.setProperty("display", "none", "important");
      }
    });
  }

  function injectStaticHideCSS() {
    if (document.getElementById("royhati_static_hide_css")) return;
    const st = document.createElement("style");
    st.id = "royhati_static_hide_css";
    st.textContent = `
      button[style*="position:fixed"][style*="right:10px"],
      #royhati_bottom_action_bar ~ div:not(#royhati_sec_menu_body):not(#royhati_inline_admin_panel),
      .royhati-legacy-sec-card { display: none !important; }
    `;
    document.head.appendChild(st);
  }
  function ensureCleanBar() {
    injectStaticHideCSS();
    const modulesWrap = document.querySelector(".modules-list, .dashboard-modules, #modulesList") || document.body;
    let bar = document.getElementById("royhati_bottom_action_bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "royhati_bottom_action_bar";
      bar.style.cssText = "display:flex;flex-direction:column;gap:12px;margin:16px auto 28px;max-width:680px;padding:12px;background:#eaf6ef;border:1px solid #b7dec8;border-radius:16px;position:relative;z-index:20;";
      if (modulesWrap && modulesWrap.parentElement) {
        modulesWrap.parentElement.insertBefore(bar, modulesWrap.nextSibling);
      } else {
        document.body.appendChild(bar);
      }
    }

    bar.innerHTML = `
      <button type="button" id="royhati_sec_toggle_btn" style="background:#0b5d3b;color:#fff;border:none;border-radius:12px;padding:13px 16px;font-weight:700;font-size:16px;cursor:pointer;width:100%;">সিকিউরিটি ও ব্যাকআপ ▾</button>
      <div id="royhati_sec_menu_body" style="display:none;flex-wrap:wrap;justify-content:center;gap:10px;padding:14px;background:#0d3b2b;border-radius:14px;border:1px solid #1f6f50;">
        <button type="button" id="royhati_json_backup_btn" style="background:#14532d;color:#fff;border:1px solid #34d399;border-radius:10px;padding:10px 14px;font-weight:600;cursor:pointer;">JSON ব্যাকআপ</button>
        <button type="button" id="royhati_firebase_sync_btn" style="background:#0f766e;color:#fff;border:1px solid #5eead4;border-radius:10px;padding:10px 14px;font-weight:600;cursor:pointer;">Firebase সিংক</button>
        <button type="button" id="royhati_pass_change_btn" style="background:#1e293b;color:#fff;border:1px solid #94a3b8;border-radius:10px;padding:10px 14px;font-weight:600;cursor:pointer;">কোড/পাসওয়ার্ড বদল</button>
        <button type="button" id="royhati_all_reset_trigger" style="background:#991b1b;color:#fff;border:1px solid #fca5a5;border-radius:10px;padding:10px 14px;font-weight:600;cursor:pointer;">ALL RESET</button>
      </div>
      <button type="button" id="royhati_admin_logout_btn" style="background:#0b5d3b;color:#fff;border:none;border-radius:12px;padding:13px 16px;font-weight:700;font-size:16px;cursor:pointer;width:100%;">অ্যাডমিন লগআউট</button>
      <div id="royhati_inline_admin_panel" style="display:none;flex-direction:column;gap:10px;padding:14px;background:#0d3b2b;border-radius:14px;border:1px solid #1f6f50;color:#fff;text-align:center;">
        <div style="font-weight:700;font-size:16px;">মেইন অ্যাডমিন কন্ট্রোল প্যানেল</div>
        <button type="button" id="royhati_subadmin_toggle_btn" style="background:#14532d;color:#fff;border:1px solid #6ee7b7;border-radius:10px;padding:10px 14px;font-weight:600;cursor:pointer;width:100%;">সাব-অ্যাডমিন একাউন্ট অনুমোদন ও তালিকা</button>
        <div id="royhati_subadmin_list_box" style="display:none;text-align:left;"></div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;">
          <button type="button" id="royhati_panel_pw_btn" style="background:#14532d;color:#fff;border:1px solid #6ee7b7;border-radius:10px;padding:10px 14px;font-weight:600;cursor:pointer;flex:1;min-width:160px;">পাসওয়ার্ড ও কোড পরিবর্তন</button>
          <button type="button" id="royhati_panel_dash_btn" style="background:#14532d;color:#fff;border:1px solid #6ee7b7;border-radius:10px;padding:10px 14px;font-weight:600;cursor:pointer;flex:1;min-width:160px;">ড্যাশবোর্ডে ফিরে যান</button>
        </div>
        <button type="button" id="royhati_panel_logout_red" style="background:#7f1d1d;color:#fff;border:1px solid #fca5a5;border-radius:10px;padding:11px 16px;font-weight:700;cursor:pointer;width:100%;">লগআউট করুন</button>
      </div>
    `;

    const secBtn = document.getElementById("royhati_sec_toggle_btn");
    const secMenu = document.getElementById("royhati_sec_menu_body");
    secBtn.onclick = function(e) {
      e.preventDefault();
      secMenu.style.display = secMenu.style.display === "flex" ? "none" : "flex";
    };

    const admBtn = document.getElementById("royhati_admin_logout_btn");
    const admPanel = document.getElementById("royhati_inline_admin_panel");
    admBtn.onclick = function(e) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const open = admPanel.style.display === "flex";
      admPanel.style.display = open ? "none" : "flex";
      if (!open) renderSubadminList(document.getElementById("royhati_subadmin_list_box"));
    };

    const subBtn = document.getElementById("royhati_subadmin_toggle_btn");
    const subBox = document.getElementById("royhati_subadmin_list_box");
    subBtn.onclick = function() {
      const open = subBox.style.display === "block";
      subBox.style.display = open ? "none" : "block";
      if (!open) renderSubadminList(subBox);
    };

    document.getElementById("royhati_panel_pw_btn").onclick = function() {
      if (typeof window.royhatiUpdateResetSecurity === "function") window.royhatiUpdateResetSecurity();
      else if (typeof window.openPanel === "function") window.openPanel();
    };

    document.getElementById("royhati_panel_dash_btn").onclick = function() {
      admPanel.style.display = "none";
      const modal = document.getElementById("royhatiAdvM40");
      if (modal) modal.style.display = "none";
    };

    document.getElementById("royhati_panel_logout_red").onclick = function() {
      if (typeof window.__royhatiExecuteActualLogout === "function") {
        window.__royhatiExecuteActualLogout();
      } else {
        location.replace(location.pathname + location.search);
      }
    };

    document.getElementById("royhati_json_backup_btn").onclick = function() {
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

    document.getElementById("royhati_firebase_sync_btn").onclick = function() {
      window.dispatchEvent(new Event("royhati:members-updated"));
      window.dispatchEvent(new Event("storage"));
      alert("Firebase সিংক ট্রিগার করা হয়েছে।");
    };

    document.getElementById("royhati_pass_change_btn").onclick = function() {
      if (typeof window.royhatiUpdateResetSecurity === "function") window.royhatiUpdateResetSecurity();
      else if (typeof window.openPanel === "function") window.openPanel();
    };

    document.getElementById("royhati_all_reset_trigger").onclick = function() {
      if (typeof window.royhatiExecuteDoubleConfirmReset === "function") window.royhatiExecuteDoubleConfirmReset();
      else {
        const el = document.getElementById("royhati_all_reset_btn");
        if (el) el.click();
      }
    };

    cleanupExtras();
      }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureCleanBar);
  } else {
    ensureCleanBar();
  }
})();
