(function(){
  if (window.__royhatiFirebaseAutosync) return;
  window.__royhatiFirebaseAutosync = true;

  // চাইলে এখানে সরাসরি আপনার Firebase DB URL বসিয়ে দিন (ম্যানুয়াল prompt লাগবে না)
  const EMBEDDED_DB_URL = "";
  const SYNC_PATH = "/royhati_somiti/aikya-sanchay-samity";
  const DATA_KEYS = [
    "oikko_members", "royhati_members", "samity_members",
    "oikko_savings", "oikko_loans", "oikko_repayments",
    "oikko_transactions", "oikko_passbooks", "oikko_passbook_logs", "oikko_sec_unique_invites_v3", "royhati_custom_invite_code", "oikko_sec_devices_v1", "oikko_sec_admins_v1", "royhati_users_v1", "oikko_sec_unique_invites_v1", "royhati_invite_codes_v18", "oikko_admins", "oikko_devices"
  ];

  function getDbUrl() {
    return (EMBEDDED_DB_URL || localStorage.getItem("royhati_firebase_db_url") || "").trim().replace(/\/+$/, "");
  }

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
    const url = getDbUrl();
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
    const url = getDbUrl();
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
    timer = setTimeout(pushToFirebase, 500);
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

  setInterval(pushToFirebase, 30000);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", pullFromFirebase);
  } else {
    pullFromFirebase();
  }
})();
