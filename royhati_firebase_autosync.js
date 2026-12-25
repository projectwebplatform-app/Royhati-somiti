(function(){
  if (window.__royhatiFirebaseAutosync) return;
  window.__royhatiFirebaseAutosync = true;

  // আপনার Firebase Realtime Database URL (যেমন: https://YOUR-PROJECT-default-rtdb.firebaseio.com)
  const FIREBASE_DB_URL = window.ROYHATI_FIREBASE_DB_URL || localStorage.getItem("royhati_firebase_db_url") || "";
  const SYNC_PATH = "/royhati_somiti/aikya-sanchay-samity";

  const DATA_KEYS = [
    "oikko_members", "royhati_members", "samity_members",
    "oikko_savings", "oikko_loans", "oikko_repayments",
    "oikko_transactions", "oikko_passbooks", "oikko_passbook_logs"
  ];

  function collectLocalSnapshot() {
    const snap = { updatedAt: new Date().toISOString(), data: {} };
    DATA_KEYS.forEach(k => {
      try {
        const raw = localStorage.getItem(k);
        if (raw !== null) snap.data[k] = JSON.parse(raw);
      } catch (_) {}
    });
    return snap;
  }

  function applyRemoteSnapshot(snap) {
    if (!snap || !snap.data || typeof snap.data !== "object") return;
    let changed = false;
    DATA_KEYS.forEach(k => {
      const remoteVal = snap.data[k];
      if (!Array.isArray(remoteVal) || remoteVal.length === 0) return;
      const localRaw = localStorage.getItem(k);
      let localArr = [];
      try { localArr = JSON.parse(localRaw || "[]"); } catch (_) {}
      if (!Array.isArray(localArr) || localArr.length === 0) {
        localStorage.setItem(k, JSON.stringify(remoteVal));
        changed = true;
      }
    });
    if (changed) {
      window.dispatchEvent(new Event("royhati:members-updated"));
      window.dispatchEvent(new Event("storage"));
    }
  }

  async function pushToFirebase() {
    const url = (FIREBASE_DB_URL || localStorage.getItem("royhati_firebase_db_url") || "").replace(/\/+$/, "");
    const snap = collectLocalSnapshot();
    try { localStorage.setItem("royhati_last_backup_snapshot", JSON.stringify(snap)); } catch (_) {}
    if (!url || !/^https?:\/\//i.test(url)) return;
    try {
      await fetch(url + SYNC_PATH + ".json", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(snap)
      });
    } catch (_) {}
  }

  async function pullFromFirebase() {
    const url = (FIREBASE_DB_URL || localStorage.getItem("royhati_firebase_db_url") || "").replace(/\/+$/, "");
    if (!url || !/^https?:\/\//i.test(url)) return;
    try {
      const res = await fetch(url + SYNC_PATH + ".json");
      if (!res.ok) return;
      const snap = await res.json();
      applyRemoteSnapshot(snap);
    } catch (_) {}
  }

  window.royhatiSetFirebaseUrl = function(url) {
    const clean = String(url || "").trim().replace(/\/+$/, "");
    if (!clean) return;
    localStorage.setItem("royhati_firebase_db_url", clean);
    pushToFirebase();
    alert("Firebase ক্লাউড URL সংরক্ষিত হয়েছে এবং অটো-সিংক চালু হয়েছে।");
  };

  window.royhatiDownloadBackup = function() {
    const snap = collectLocalSnapshot();
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "royhati-somiti-backup-" + new Date().toISOString().slice(0, 10) + ".json";
    a.click();
  };

  // ভুলবশত এক ক্লিকে ডাটা মুছে যাওয়া বন্ধ
  const origClear = localStorage.clear.bind(localStorage);
  localStorage.clear = function() {
    const keepUrl = localStorage.getItem("royhati_firebase_db_url");
    const keepSnap = localStorage.getItem("royhati_last_backup_snapshot");
    origClear();
    if (keepUrl) localStorage.setItem("royhati_firebase_db_url", keepUrl);
    if (keepSnap) localStorage.setItem("royhati_last_backup_snapshot", keepSnap);
  };

  let timer = null;
  function scheduleSync() {
    clearTimeout(timer);
    timer = setTimeout(pushToFirebase, 600);
  }

  window.addEventListener("storage", scheduleSync);
  window.addEventListener("royhati:members-updated", scheduleSync);
  document.addEventListener("submit", scheduleSync, true);
  document.addEventListener("click", e => {
    const b = e.target && e.target.closest("button");
    if (!b) return;
    if (/সংরক্ষণ|save|ভর্তি|আদায়|collect|পরিশোধ|withdraw|reinvest/i.test(b.textContent || "")) {
      scheduleSync();
    }
  }, true);

  // নিচে ছোট ব্যাকআপ বাটন যুক্ত করা
  function mountBackupBar() {
    if (document.getElementById("royhati_cloud_backup_bar")) return;
    const bar = document.createElement("div");
    bar.id = "royhati_cloud_backup_bar";
    bar.style.cssText = "margin:16px auto;max-width:680px;text-align:center;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;";
    bar.innerHTML =
      '<button type="button" onclick="royhatiDownloadBackup()" style="padding:8px 12px;border:none;border-radius:8px;background:#1f7a4c;color:#fff;font-weight:700;cursor:pointer;">JSON ব্যাকআপ নামান</button>' +
      '<button type="button" onclick="const u=prompt(\'Firebase Realtime DB URL দিন:\',localStorage.getItem(\'royhati_firebase_db_url\')||\'\');if(u)royhatiSetFirebaseUrl(u);" style="padding:8px 12px;border:none;border-radius:8px;background:#0f766e;color:#fff;font-weight:700;cursor:pointer;">Firebase সিংক সেট করুন</button>';
    document.body.appendChild(bar);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => { mountBackupBar(); pullFromFirebase(); });
  } else {
    mountBackupBar();
    pullFromFirebase();
  }
})();
