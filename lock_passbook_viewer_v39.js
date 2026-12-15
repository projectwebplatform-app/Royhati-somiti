const fs = require("fs");
const { execSync } = require("child_process");

// 1) Save current work in Git first
try {
  execSync('git add -A && git commit -m "Save progress before passbook viewer security v38" || true', { stdio: "inherit" });
} catch (_) {}

const tag = "royhatiPassbookViewerLockV39";
const lockScript = `
<script id="${tag}">
(function () {
  if (window.__royhatiPassbookViewerLockV39) return;
  window.__royhatiPassbookViewerLockV39 = true;

  const params = new URLSearchParams(window.location.search || "");
  const isSharedMemberLink =
    params.has("member") ||
    params.has("roll") ||
    params.has("id") ||
    params.has("code") ||
    params.has("passbook") ||
    /passbook/i.test(window.location.pathname || "") ||
    sessionStorage.getItem("royhati_passbook_locked_mode") === "1";

  if (isSharedMemberLink) {
    try { sessionStorage.setItem("royhati_passbook_locked_mode", "1"); } catch (_) {}
    // Clear any admin/dashboard session flags when opening a shared member passbook
    try {
      sessionStorage.removeItem("royhati_tab_unlocked_v36");
      sessionStorage.removeItem("royhati_active_role_v36");
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i) || "";
        if (/active_session|logged_in|current_user|auth_user/i.test(k)) {
          localStorage.removeItem(k);
        }
      }
    } catch (_) {}

    // Trap history so pressing Back never enters dashboard or previous internal pages
    try {
      history.replaceState({ royhatiPassbookOnly: true }, "", window.location.href);
      history.pushState({ royhatiPassbookOnly: true }, "", window.location.href);
    } catch (_) {}

    window.addEventListener("popstate", function () {
      try {
        history.pushState({ royhatiPassbookOnly: true }, "", window.location.href);
      } catch (_) {}
      // If back is pressed from shared passbook, exit to blank/closed view rather than dashboard
      if (window.opener || window.history.length <= 2) {
        try { window.close(); } catch (_) {}
      }
      document.body.innerHTML =
        '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#071d14;color:#ecfdf5;font-family:sans-serif;padding:20px;text-align:center;"><div><h3>সদস্য পাসবুক সেশন শেষ হয়েছে</h3><p>পাসবুক পুনরায় দেখতে শেয়ার করা লিংকটি আবার ওপেন করুন।</p></div></div>';
    });

    function lockViewOnlyAndBlockDashboard() {
      if (!document.body) return;

      // Block links or buttons pointing to dashboard, index, admin, edit, delete, add, or login
      document.querySelectorAll("a,button,input[type='submit'],input[type='button']").forEach((el) => {
        const href = (el.getAttribute && el.getAttribute("href")) || "";
        const txt = ((el.textContent || el.value || "") + "").trim();
        const idOrCls = ((el.id || "") + " " + (el.className || "")).toLowerCase();

        if (/index\.html|dashboard|ড্যাশবোর্ড|হোম|মূল\s*পাতা|admin|অ্যাডমিন|লগইন|login/i.test(href + " " + txt + " " + idOrCls)) {
          el.style.setProperty("display", "none", "important");
          el.disabled = true;
          el.setAttribute("href", "#locked");
          el.onclick = function (ev) {
            ev.preventDefault();
            ev.stopImmediatePropagation();
            return false;
          };
        }

        // Disable edit/delete/add/save/collect controls so member is strictly view-only
        if (/সম্পাদনা|এডিট|edit|মুছুন|ডিলিট|delete|সাসপেন্ড|suspend|অনুমোদন|approve|জমা\s*দিন|আদায়|তৈরি|নতুন\s*সদস্য|add|save/i.test(txt)) {
          if (!/প্রিন্ট|print|ডাউনলোড|pdf/i.test(txt)) {
            el.style.setProperty("display", "none", "important");
            el.disabled = true;
          }
        }
      });

      // Make inputs/textareas/selects read-only/disabled in view-only mode
      document.querySelectorAll("input,textarea,select").forEach((inp) => {
        inp.readOnly = true;
        inp.disabled = true;
      });
    }

    document.addEventListener("click", function (e) {
      const target = e.target && e.target.closest ? e.target.closest("a,button") : null;
      if (!target) return;
      const href = (target.getAttribute && target.getAttribute("href")) || "";
      const txt = ((target.textContent || "") + "").trim();
      if (/index\.html|dashboard|ড্যাশবোর্ড|admin|অ্যাডমিন|লগইন/i.test(href + " " + txt)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return false;
      }
    }, true);

    setInterval(lockViewOnlyAndBlockDashboard, 250);
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", lockViewOnlyAndBlockDashboard);
    } else {
      lockViewOnlyAndBlockDashboard();
    }
  }
})();
</script>`;

const targets = ["passbook.html", "index.html"].filter((f) => fs.existsSync(f));
for (const f of targets) {
  let content = fs.readFileSync(f, "utf8");
  content = content.replace(new RegExp(`<script id="${tag}">[\\s\\S]*?<\\/script>\\s*`, "g"), "");
  content = /<\/body>/i.test(content)
    ? content.replace(/<\/body>/i, lockScript + "\n</body>")
    : content + "\n" + lockScript;
  fs.writeFileSync(f, content, "utf8");
  console.log(`=== APPLIED PASSBOOK VIEWER LOCK V39 TO ${f} ===`);
}
