(function () {
  if (window.__royhatiFirebaseAutosync) return;
  window.__royhatiFirebaseAutosync = true;

  const EMBEDDED_DB_URL = "";
  const SYNC_PATH = "/royhati_somiti/aikya-sanchay-samity";
  const BACKUP_KEY = "royhati_last_backup_snapshot";
  const DB_URL_KEY = "royhati_firebase_db_url";
  const DATA_KEYS = [
    "oikko_members", "royhati_members", "samity_members",
    "oikko_savings", "oikko_loans", "oikko_repayments",
    "oikko_transactions", "oikko_passbooks", "oikko_passbook_logs",
    "oikko_sec_unique_invites_v3", "royhati_custom_invite_code",
    "oikko_sec_device_s_v1", "oikko_sec_admins_v1", "royhati_users_v1",
    "oikko_sec_unique_invites_v1", "royhati_invite_codes_v18",
    "oikko_admins", "oikko_devices"
  ];

  function getDbUrl() {
    return (EMBEDDED_DB_URL || localStorage.getItem(DB_URL_KEY) || "").trim().replace(/\/+$/, "");
  }

  function hasAnyLocalData() {
    return DATA_KEYS.some(k => {
      try {
        const raw = localStorage.getItem(k);
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.length > 0 : Boolean(parsed);
      } catch (_) {
        return false;
      }
    });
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

  function saveBackupSnapshot(snap) {
    try {
      if (snap && snap.data && Object.keys(snap.data).length > 0) {
        localStorage.setItem(BACKUP_KEY, JSON.stringify(snap));
      }
    } catch (_) {}
  }

  function applySnapshot(snap, onlyIfEmpty) {
    if (!snap || !snap.data || typeof snap.data !== "object") return false;
    let changed = false;
    DATA_KEYS.forEach(k => {
      const val = snap.data[k];
      if (!Array.isArray(val) || val.length === 0) return;
      let localArr = [];
      try {
        localArr = JSON.parse(localStorage.getItem(k) || "[]");
      } catch (_) {
        localArr = [];
      }
      if (!Array.isArray(localArr) || (onlyIfEmpty ? localArr.length === 0 : val.length >= localArr.length)) {
        localStorage.setItem(k, JSON.stringify(val));
        changed = true;
      }
    });
    if (changed) {
      window.dispatchEvent(new Event("royhati:members-updated"));
      window.dispatchEvent(new Event("storage"));
    }
    return changed;
  }

  function restoreFromLocalBackupIfEmpty() {
    if (hasAnyLocalData()) return false;
    try {
      const raw = localStorage.getItem(BACKUP_KEY);
      if (!raw) return false;
      const snap = JSON.parse(raw);
      return applySnapshot(snap, true);
    } catch (_) {
      return false;
    }
  }

  async function pushToFirebase() {
    const snap = collectLocalSnapshot();
    if (hasAnyLocalData()) saveBackupSnapshot(snap);
    const url = getDbUrl();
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
    restoreFromLocalBackupIfEmpty();
    const url = getDbUrl();
    if (!url || !/^https?:\/\//i.test(url)) return;
    try {
      const res = await fetch(url + SYNC_PATH + ".json");
      if (!res.ok) return;
      const snap = await res.json();
      if (snap && snap.data) {
        saveBackupSnapshot(snap);
        applySnapshot(snap, !hasAnyLocalData());
      }
    } catch (_) {}
  }

  window.royhatiSetFirebaseUrl = function (url) {
    const clean = String(url || "").trim().replace(/\/+$/, "");
    if (!clean) return;
    localStorage.setItem(DB_URL_KEY, clean);
    pushToFirebase();
  };

  window.royhatiDownloadBackup = function () {
    const snap = collectLocalSnapshot();
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "royhati-somiti-backup-" + new Date().toISOString().slice(0, 10) + ".json";
    a.click();
  };

  window.__royhatiAllowExplicitReset = false;
  const origClear = localStorage.clear.bind(localStorage);
  localStorage.clear = function () {
    const keepUrl = localStorage.getItem(DB_URL_KEY);
    const keepSnap = localStorage.getItem(BACKUP_KEY);
    if (!window.__royhatiAllowExplicitReset && hasAnyLocalData()) {
      if (keepSnap) saveBackupSnapshot(JSON.parse(keepSnap));
      return;
    }
    origClear();
    if (keepUrl) localStorage.setItem(DB_URL_KEY, keepUrl);
    if (keepSnap) localStorage.setItem(BACKUP_KEY, keepSnap);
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
    if (/সঞ্চয়|save|ভর্তি|আদায়|collect|পরিশোধ|withdraw|reinvest/i.test(b.textContent || "")) {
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
