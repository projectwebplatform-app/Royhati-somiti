(function () {
  if (window.__royhatiAutoWeekSyncLoaded) return;
  window.__royhatiAutoWeekSyncLoaded = true;

  const DEFAULT_START = "2026-10-02";

  function readArr(key) {
    try {
      const v = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(v) ? v : [];
    } catch (_) {
      return [];
    }
  }

  function parseDateSafe(d) {
    const dt = new Date((d || DEFAULT_START) + "T00:00:00");
    return isNaN(dt.getTime()) ? new Date(DEFAULT_START + "T00:00:00") : dt;
  }

  function addDaysStr(baseDateStr, days) {
    const dt = parseDateSafe(baseDateStr);
    dt.setDate(dt.getDate() + days);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const day = String(dt.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function getBanglaDay(dateStr) {
    const days = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
    const dt = parseDateSafe(dateStr);
    return days[dt.getDay()] || "";
  }

  function getMemberId(obj) {
    return String((obj && (obj.memberId || obj.rollNo || obj.id || obj.member_id)) || "").trim();
  }

  function calcNextSavingInfo(member) {
    const mid = getMemberId(member);
    const joinDate = (member && (member.admissionDate || member.joinDate)) || DEFAULT_START;
    const allSavings = readArr("oikko_savings");
    const paidCount = allSavings.filter(s => {
      if (!s) return false;
      const smid = getMemberId(s);
      const isMatch = smid === mid;
      const isPaid = !s.status || String(s.status).includes("জমা") || String(s.status).toLowerCase() === "paid";
      return isMatch && isPaid && (parseFloat(s.amount || 0) > 0);
    }).length;

    const nextWeekNum = paidCount + 1;
    const nextDate = addDaysStr(joinDate, paidCount * 7);
    const todayStr = new Date().toISOString().slice(0, 10);
    const totalExpectedWeeks = Math.max(1, Math.floor((parseDateSafe(todayStr) - parseDateSafe(joinDate)) / (7 * 86400000)) + 1);
    const dueWeeks = Math.max(0, totalExpectedWeeks - paidCount);
    return { paidCount, nextWeekNum, nextDate, dueWeeks, dayName: getBanglaDay(nextDate) };
  }

  function calcNextLoanInfo(loan) {
    const startDate = (loan && (loan.date || loan.loanDate || loan.admissionDate)) || DEFAULT_START;
    const loanId = String((loan && (loan.loanId || loan.id)) || "").trim();
    const mid = getMemberId(loan);
    const allRepays = readArr("oikko_repayments");
    const paidCount = allRepays.filter(r => {
      if (!r) return false;
      if (loanId && String(r.loanId || "").trim() === loanId) return true;
      return !loanId && getMemberId(r) === mid;
    }).length;

    const dueAmount = Math.max(0, Number(loan && (loan.dueAmount ?? loan.remaining ?? 0)));
    const nextWeekNum = paidCount + 1;
    const nextDate = addDaysStr(startDate, paidCount * 7);
    const totalInstallments = Math.max(1, parseInt((loan && (loan.totalWeeks ?? loan.installments)) || 24, 10));
    const remainingInstallments = dueAmount <= 0 ? 0 : Math.max(0, totalInstallments - paidCount);
    return { paidCount, nextWeekNum, nextDate, remainingInstallments, dueAmount, dayName: getBanglaDay(nextDate) };
  }

  function injectBadge(targetEl, id, html) {
    if (!targetEl) return;
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement("div");
      el.id = id;
      el.style.cssText = "margin:8px 0;padding:8px 12px;border-radius:8px;background:#ecfdf5;border:1px solid #10b981;color:#065f46;font-size:13px;font-weight:600;";
      targetEl.parentNode.insertBefore(el, targetEl.nextSibling);
    }
    el.innerHTML = html;
  }

  function setupSavingsPage() {
    const sel = document.getElementById("memberSelect") || document.querySelector("select[id*='member' i]");
    const dateInput = document.getElementById("depositDate") || document.querySelector("input[type='date']");
    const weekInput = document.getElementById("weekName");
    if (!sel || !dateInput) return;

    function applyAuto() {
      const mid = String(sel.value || "").trim();
      const members = readArr("oikko_members");
      const m = members.find(x => getMemberId(x) === mid);
      if (!m) return;
      const info = calcNextSavingInfo(m);
      dateInput.value = info.nextDate;
      if (weekInput) weekInput.value = "সপ্তাহ " + info.nextWeekNum + " (" + info.dayName + ")";
      injectBadge(
        dateInput,
        "royhati_auto_saving_badge",
        "অটো হিসাব: জমা হয়েছে " + info.paidCount + " সপ্তাহ | পরবর্তী বকেয়া: <b>সপ্তাহ " + info.nextWeekNum + "</b> (" + info.nextDate + ", " + info.dayName + ")" +
        (info.dueWeeks > 0 ? " | মোট বকেয়া: <b>" + info.dueWeeks + " সপ্তাহ</b>" : " | সব ক্লিয়ার ✅")
      );
    }

    sel.addEventListener("change", applyAuto);
    setTimeout(applyAuto, 300);
  }

  function setupRepaymentPage() {
    const loanSel = document.getElementById("loanSelect") || document.querySelector("select[id*='loan' i]");
    const dateInput = document.getElementById("repayDate") || document.querySelector("input[type='date']");
    if (!loanSel || !dateInput) return;

    function applyAuto() {
      const lid = String(loanSel.value || "").trim();
      const loans = readArr("oikko_loans");
      const loan = loans.find(l => String(l.loanId || l.id || "").trim() === lid || getMemberId(l) === lid);
      if (!loan) return;
      const info = calcNextLoanInfo(loan);
      dateInput.value = info.nextDate;
      injectBadge(
        dateInput,
        "royhati_auto_loan_badge",
        "অটো কিস্তি হিসাব: পরিশোধ " + info.paidCount + "টি | পরবর্তী: <b>কিস্তি " + info.nextWeekNum + "</b> (" + info.nextDate + ", " + info.dayName + ") | বাকি কিস্তি: <b>" + info.remainingInstallments + "টি</b> (৳" + info.dueAmount + ")"
      );
    }

    loanSel.addEventListener("change", applyAuto);
    setTimeout(applyAuto, 300);
  }

  function setupBulkSavingsPage() {
    const rows = document.querySelectorAll("tr[data-member-id], .member-row, .bulk-row");
    const members = readArr("oikko_members");
    rows.forEach(row => {
      const mid = row.dataset.memberId || "";
      const m = members.find(x => getMemberId(x) === mid);
      if (!m) return;
      const info = calcNextSavingInfo(m);
      const badge = row.querySelector(".week-badge") || row.querySelector("td");
      if (badge && !badge.dataset.autoSet) {
        badge.dataset.autoSet = "1";
        badge.innerHTML += '<div style="font-size:11px;color:#047857;font-weight:700;">পরবর্তী: সপ্তাহ ' + info.nextWeekNum + " (" + info.nextDate + ")</div>";
      }
      const dIn = row.querySelector("input[type='date']");
      if (dIn) dIn.value = info.nextDate;
    });
  }

  function setupDefaultersSummary() {
    const target = document.querySelector("table") || document.body;
    const members = readArr("oikko_members");
    const loans = readArr("oikko_loans");
    const defaulters = [];

    members.forEach(m => {
      const mid = getMemberId(m);
      const sInfo = calcNextSavingInfo(m);
      const activeLoan = loans.find(l => getMemberId(l) === mid && String(l.status || "active") !== "closed" && Number(l.dueAmount ?? l.remaining ?? 0) > 0);
      const lInfo = activeLoan ? calcNextLoanInfo(activeLoan) : null;
      if (sInfo.dueWeeks > 0 || (lInfo && lInfo.dueAmount > 0)) {
        defaulters.push({
          name: m.fullName || m.name || mid,
          roll: mid,
          sDueWeeks: sInfo.dueWeeks,
          sNextDate: sInfo.nextDate,
          lDueAmount: lInfo ? lInfo.dueAmount : 0,
          lDueInst: lInfo ? lInfo.remainingInstallments : 0
        });
      }
    });

    let box = document.getElementById("royhati_auto_defaulter_box");
    if (!box) {
      box = document.createElement("div");
      box.id = "royhati_auto_defaulter_box";
      box.style.cssText = "margin:12px auto;padding:12px;background:#fff;border:1px solid #059669;border-radius:10px;max-width:900px;";
      target.parentNode.insertBefore(box, target);
    }

    if (!defaulters.length) {
      box.innerHTML = '<div style="color:#065f46;font-weight:700;">সকল সদস্যের সঞ্চয় ও কিস্তি সম্পূর্ণ ক্লিয়ার আছে ✅</div>';
      return;
    }

    box.innerHTML = '<div style="font-weight:700;color:#991b1b;margin-bottom:8px;">লাইভ বকেয়া ও ডিফল্টার সারসংক্ষেপ (' + defaulters.length + ' জন)</div>' +
      defaulters.map(d =>
        '<div style="padding:7px 9px;margin-bottom:6px;background:#fef2f2;border:1px solid #fecaca;border-radius:6px;font-size:13px;">' +
        '<b>' + d.name + '</b> (' + d.roll + ') — ' +
        'সঞ্চয় বকেয়া: <b>' + d.sDueWeeks + ' সপ্তাহ</b> (তারিখ: ' + d.sNextDate + ')' +
        (d.lDueAmount > 0 ? ' | কিস্তি বাকি: <b>' + d.lDueInst + 'টি</b> (৳' + d.lDueAmount + ')' : ' | ঋণ নেই/ক্লিয়ার') +
        '</div>'
      ).join("");
  }

  function setupPassbookReadOnly() {
    const sp = new URLSearchParams(location.search);
    const isShare = sp.get("passbook_view") === "1" || Boolean(sp.get("pb_member") || sp.get("member"));
    const mid = (sp.get("pb_member") || sp.get("member") || "").trim();
    if (!isShare) return;

    const adm = document.getElementById("adminControlsContainer");
    if (adm) adm.style.display = "none";

    if (mid) {
      const members = readArr("oikko_members");
      const m = members.find(x => getMemberId(x) === mid);
      const sInfo = calcNextSavingInfo(m || { memberId: mid });
      const loans = readArr("oikko_loans").filter(l => getMemberId(l) === mid);
      const activeLoan = loans.find(l => String(l.status || "active") !== "closed" && Number(l.dueAmount ?? l.remaining ?? 0) > 0);
      const lInfo = activeLoan ? calcNextLoanInfo(activeLoan) : null;

      let summary = document.getElementById("royhati_share_full_summary");
      if (!summary) {
        summary = document.createElement("div");
        summary.id = "royhati_share_full_summary";
        summary.style.cssText = "margin:10px auto;padding:12px;background:#ecfdf5;border:1.5px solid #059669;border-radius:10px;font-size:13px;line-height:1.6;";
        const anchor = document.getElementById("loanDetailsContainer") || document.body.firstChild;
        if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(summary, anchor);
      }
      summary.innerHTML =
        '<div style="font-weight:700;color:#065f46;margin-bottom:4px;">সদস্যের পূর্ণাঙ্গ পাসবুক হিসাব (শুধুমাত্র দেখার জন্য)</div>' +
        '<div>জমা সঞ্চয় সপ্তাহ: <b>' + sInfo.paidCount + 'টি</b> | বকেয়া সঞ্চয় সপ্তাহ: <b>' + sInfo.dueWeeks + 'টি</b> | পরবর্তী তারিখ: <b>' + sInfo.nextDate + '</b></div>' +
        (lInfo
          ? '<div>পরিশোধিত কিস্তি: <b>' + lInfo.paidCount + 'টি</b> | বাকি কিস্তি: <b>' + lInfo.remainingInstallments + 'টি</b> | বকেয়া ঋণ: <b>৳' + lInfo.dueAmount + '</b></div>'
          : '<div>চলমান কোনো ঋণ/বকেয়া কিস্তি নেই ✅</div>');
    }
  }

  function init() {
    const p = location.pathname.toLowerCase();
    if (p.includes("savings.html") && !p.includes("bulk-savings")) setupSavingsPage();
    if (p.includes("bulk-savings.html")) setupBulkSavingsPage();
    if (p.includes("repayment.html")) setupRepaymentPage();
    if (p.includes("defaulters.html")) setupDefaultersSummary();
    if (p.includes("passbook.html")) setupPassbookReadOnly();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
  window.addEventListener("royhati:members-updated", init);
})();
