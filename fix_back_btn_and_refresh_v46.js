const fs = require("fs");
const { execSync } = require("child_process");

// 1) Save existing work in Git first
try {
  execSync('git add -A && git commit -m "Save progress before V46 back button and refresh session fix" || true', {
    stdio: "inherit",
  });
} catch (_) {}

const tag = "royhatiBackBtnAndRefreshV46";
const scriptV46 = `
<script id="${tag}">
(function () {
  if (window.__royhatiBackBtnAndRefreshV46) return;
  window.__royhatiBackBtnAndRefreshV46 = true;

  const MOD_KEY = "royhati_active_module_v46";
  const AUTH_PERSIST_KEY = "royhati_keep_logged_in_v46";

  // Remove "← ড্যাশবোর্ডে ফিরে যান" button cleanly
  function removeDashboardBackButtons() {
    if (!document.body) return;
    document.querySelectorAll("a,button,div,span").forEach((el) => {
      const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (txt === "← ড্যাশবোর্ডে ফিরে যান" || txt === "ড্যাশবোর্ডে ফিরে যান") {
        el.remove();
      }
    });
  }

  // Track active module / tab / modal so refresh stays right where user is
  function saveCurrentLocationState() {
    try {
      const hash = window.location.hash || "";
      const activeMod =
        document.querySelector(".module-card.active, .tab-pane.active, [data-module].active, .modal.show, .modal.active");
      const modId = activeMod ? (activeMod.id || activeMod.getAttribute("data-module") || "") : "";
      localStorage.setItem(MOD_KEY, JSON.stringify({ hash, modId, ts: Date.now() }));
      localStorage.setItem(AUTH_PERSIST_KEY, "1");
    } catch (_) {}
  }

  function restoreCurrentLocationState() {
    try {
      const raw = localStorage.getItem(MOD_KEY);
      if (!raw) return;
      const st = JSON.parse(raw);
      if (st && st.modId) {
        const target = document.getElementById(st.modId);
        if (target && typeof target.click === "function" && !target.classList.contains("active")) {
          target.click();
        }
      }
    } catch (_) {}
  }

  // Keep session alive on reload/refresh (only clear when explicit logout button is clicked)
  document.addEventListener("click", (e) => {
    const btn = e.target && e.target.closest ? e.target.closest("button,a") : null;
    if (btn) {
      const t = (btn.textContent || "").trim();
      if (/লগআউট|logout|বের\s*হোন/i.test(t) && !/ড্যাশবোর্ডে\s*ফিরে/i.test(t)) {
        try {
          localStorage.removeItem(MOD_KEY);
          localStorage.removeItem(AUTH_PERSIST_KEY);
          sessionStorage.removeItem("royhati_tab_unlocked_v36");
        } catch (_) {}
      } else {
        setTimeout(saveCurrentLocationState, 80);
      }
    }
  }, true);

  window.addEventListener("beforeunload", saveCurrentLocationState);
  window.addEventListener("hashchange", saveCurrentLocationState);

  function runV46() {
    removeDashboardBackButtons();
    restoreCurrentLocationState();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runV46);
  } else {
    runV46();
  }
  setTimeout(runV46, 300);
})();
</script>`;

["passbook.html", "index.html"].forEach((f) => {
  if (!fs.existsSync(f)) return;
  let c = fs.readFileSync(f, "utf8");
  // Remove any "← ড্যাশবোর্ডে ফিরে যান" button directly in HTML
  c = c.replace(/<(a|button)[^>]*>\s*←\s*ড্যাশবোর্ডে\s*ফিরে\s*যান\s*<\/\1>/gi, "");
  c = c.replace(new RegExp(`<script id="${tag}">[\\s\\S]*?<\\/script>\\s*`, "g"), "");
  c = /<\/body>/i.test(c) ? c.replace(/<\/body>/i, scriptV46 + "\n</body>") : c + "\n" + scriptV46;
  fs.writeFileSync(f, c, "utf8");
  console.log(`=== APPLIED V46 TO ${f} ===`);
});
