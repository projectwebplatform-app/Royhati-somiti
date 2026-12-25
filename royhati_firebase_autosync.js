(function(){
  if (window.__royhatiFirebaseAutosync) return;
  window.__royhatiFirebaseAutosync = true;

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
      let localArr = [];
      try { localArr = JSON.parse(localStorage.getItem(k) || "[]"); } catch (_) {}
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
    const url = (localStorage.getItem("royhati_firebase_db_url") || "").trim().replace(/\/+$/, "");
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
    const url = (localStorage.getItem("royhati_firebase_db_url") || "").trim().replace(/\/+$/, "");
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
    alert("সংরক্ষিত হয়েছে।");
  };

  window.royhatiDownloadBackup = function() {
    const snap = collectLocalSnapshot();
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "royhati-somiti-backup-" + new Date().toISOString().slice(0, 10) + ".json";
    a.click();
  };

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

  // আলাদা বড় ব্যাকআপ বার আর দেখানো হবে না; সবকিছু মেইন অ্যাডমিনের ড্রপডাউনে থাকবে
  const oldBar = document.getElementById("royhati_cloud_backup_bar");
  if (oldBar) oldBar.remove();

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", pullFromFirebase);
  } else {
    pullFromFirebase();
  }
})();
