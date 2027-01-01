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

  function normId(val) {
    return String(val || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  }

  function getMemberIds(obj) {
    if (!obj) return [];
    return [obj.memberId, obj.rollNo, obj.roll, obj.id, obj.member_id, obj.code]
      .map(normId)
      .filter(Boolean);
  }

  function normalizeDateStr(d) {
    if (!d) return "";
    const s = String(d).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (m) {
      const dd = m[1].padStart(2, "0");
      const mm = m[2].padStart(2, "0");
      return m[3] + "-" + mm + "-" + dd;
    }
    const dt = new Date(s);
    if (!isNaN(dt.getTime())) {
      return dt.toISOString().slice(0, 10);
    }
    return "";
  }

  function parseDateSafe(d) {
    const norm = normalizeDateStr(d) || DEFAULT_START;
    const dt = new Date(norm + "T00:00:00");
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

  function calcNextSavingInfo(member) {
    const mIds = getMemberIds(member);
    const mName = String((member && (member.fullName || member.name)) || "").trim().toLowerCase();
    const joinDate = normalizeDateStr(member && (member.admissionDate || member.joinDate)) || DEFAULT_START;

    const allSavings = readArr("oikko_savings");
    const validSavings = allSavings.filter(s => {
      if (!s) return false;
      const amt = parseFloat(String(s.amount ?? s.total ?? 0).replace(/[^\d.-]/g, "")) || 0;
      if (amt <= 0) return false;
      const sIds = getMemberIds(s);
      const idMatch = mIds.length && sIds.some(id => mIds.includes(id));
      const sName = String(s.memberName || s.name || "").trim().toLowerCase();
      const nameMatch = !idMatch && mName && sName && sName === mName;
      if (!idMatch && !nameMatch) return false;
      const status = String(s.status || "").toLowerCase();
      return !status.includes("cancel") && !status.includes("void") && !status.includes("বাতিল");
    });

    const paidCount = validSavings.length;
    let latestDate = "";
    validSavings.forEach(s => {
      const sd = normalizeDateStr(s.date || s.depositDate || s.paidDate || s.createdAt);
      if (sd && (!latestDate || sd > latestDate)) latestDate = sd;
    });

    const nextWeekNum = paidCount + 1;
    const nextDate = latestDate ? addDaysStr(latestDate, 7) : addDaysStr(joinDate, paidCount * 7);

    const todayStr = new Date().toISOString().slice(0, 10);
    const totalExpectedWeeks = Math.max(
      1,
      Math.floor((parseDateSafe(todayStr) - parseDateSafe(joinDate)) / (7 * 86400000)) + 1
    );
    const dueWeeks = Math.max(0, totalExpectedWeeks - paidCount);

    return {
      paidCount,
      latestDate,
      nextWeekNum,
      nextDate,
      dueWeeks,
      joinDate,
      dayName: getBanglaDay(nextDate)
    };
  }

  function calcNextLoanInfo(loan) {
    const startDate = normalizeDateStr(loan && (loan.date || loan.loanDate || loan.admissionDate)) || DEFAULT_START;
    const loanId = normId(loan && (loan.loanId || loan.id));
    const mIds = getMemberIds(loan);
    const allRepays = readArr("oikko_repayments");
    const paidRepays = allRepays.filter(r => {
      if (!r) return false;
      const amt = parseFloat(String(r.amount ?? 0).replace(/[^\d.-]/g, "")) || 0;
      if (amt <= 0) return false;
      const rLoanId = normId(r.loanId || r.id);
      if (loanId && rLoanId === loanId) return true;
      const rIds = getMemberIds(r);
      return !loanId && mIds.length && rIds.some(id => mIds.includes(id));
    });

    const paidCount = paidRepays.length;
    let latestDate = "";
    paidRepays.forEach(r => {
      const rd = normalizeDateStr(r.date || r.repayDate || r.paidDate);
      if (rd && (!latestDate || rd > latestDate)) latestDate = rd;
    });

    const dueAmount = Math.max(0, Number(loan && (loan.dueAmount ?? loan.remaining ?? 0)));
    const nextWeekNum = paidCount + 1;
    const nextDate = latestDate ? addDaysStr(latestDate, 7) : addDaysStr(startDate, paidCount * 7);
    const totalInstallments = Math.max(1, parseInt((loan && (loan.totalWeeks ?? loan.installments)) || 24, 10));
    const remainingInstallments = dueAmount <= 0 ? 0 : Math.max(0, totalInstallments - paidCount);
    return { paidCount, latestDate, nextWeekNum, nextDate, remainingInstallments, dueAmount, dayName: getBanglaDay(nextDate) };
  }

  function injectBadge(targetEl, id, html) {
    if (!targetEl) return;
    let el = document.getElementById(id);
    if (!html) {
      if (el) el.style.display = "none";
      return;
    }
    if (!el) {
      el = document.createElement("div");
      el.id = id;
      el.style.cssText = "margin:8px 0;padding:8px 12px;border-radius:8px;background:#ecfdf5;border:1px solid #10b981;color:#065f46;font-size:13px;font-weight:600;";
      targetEl.parentNode.insertBefore(el, targetEl.nextSibling);
    }
    el.style.display = "block";
    el.innerHTML = html;
  }

  function renderSavingsHistoryTable() {
    const tbody = document.getElementById("savingsTableBody");
    if (!tbody) return;
    const savings = readArr("oikko_savings").filter(s => {
      if (!s) return false;
      const amt = parseFloat(String(s.amount ?? s.total ?? 0).replace(/[^\d.-]/g, "")) || 0;
      const dt = normalizeDateStr(s.date || s.depositDate || s.paidDate);
      return amt > 0 || Boolean(dt);
    });
    const members = readArr("oikko_members");
    if (!savings.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#666;padding:10px;">এখনও কোনো সঞ্চয় জমা হয়নি।</td></tr>';
      return;
    }
    const recent = savings.slice().reverse().slice(0, 25);
    tbody.innerHTML = recent.map(s => {
      const sIds = getMemberIds(s);
      const m = members.find(x => getMemberIds(x).some(id => sIds.includes(id)));
      const name = s.memberName || s.name || (m ? (m.fullName || m.name) : (s.memberId || s.rollNo || "-"));
      const date = normalizeDateStr(s.date || s.depositDate || s.paidDate) || "-";
      const week = s.weekName || s.week || "-";
      const amt = Number(s.amount || 0);
      const collector = s.collector || s.collectedBy || "ক্যাশিয়ার";
      return `<tr>
        <td>${date}</td>
        <td>${name}</td>
        <td>${week}</td>
        <td><b>৳${amt}</b></td>
        <td>${collector}</td>
      </tr>`;
    }).join("");
  }

  function setupSavingsPage() {
    const sel = document.getElementById("memberSelect") || document.querySelector("select[id*='member' i]");
    const dateInput = document.getElementById("depositDate") || document.querySelector("input[type='date']");
    const weekInput = document.getElementById("weekName");
    if (!sel || !dateInput) return;

    function applyAuto() {
      const rawVal = String(sel.value || "").trim();
      const targetNorm = normId(rawVal);
      if (!targetNorm) {
        if (weekInput) weekInput.value = "";
        injectBadge(dateInput, "royhati_auto_saving_badge", "");
        return;
      }
      const members = readArr("oikko_members");
      const m = members.find(x => getMemberIds(x).includes(targetNorm)) || { memberId: rawVal, admissionDate: DEFAULT_START };
      const info = calcNextSavingInfo(m);
      dateInput.value = info.nextDate;
      if (weekInput) weekInput.value = "সপ্তাহ " + info.nextWeekNum + " (" + info.dayName + ")";
      injectBadge(
        dateInput,
        "royhati_auto_saving_badge",
        "অটো হিসাব: জমা হয়েছে <b>" + info.paidCount + " সপ্তাহ</b>" +
        (info.latestDate ? " (সর্বশেষ: " + info.latestDate + ")" : "") +
        " | পরবর্তী বকেয়া: <b>সপ্তাহ " + info.nextWeekNum + "</b> (" + info.nextDate + ", " + info.dayName + ")" +
        (info.dueWeeks > 0 ? " | মোট বকেয়া: <b>" + info.dueWeeks + " সপ্তাহ</b>" : " | সব ক্লিয়ার ✅")
      );
    }

    sel.addEventListener("change", applyAuto);
    renderSavingsHistoryTable();
    setTimeout(() => { applyAuto(); renderSavingsHistoryTable(); }, 250);
  }

  function setupRepaymentPage() {
    const loanSel = document.getElementById("loanSelect") || document.querySelector("select[id*='loan' i]");
    const dateInput = document.getElementById("repayDate") || document.querySelector("input[type='date']");
    if (!loanSel || !dateInput) return;

    function applyAuto() {
      const lid = normId(loanSel.value);
      if (!lid) {
        injectBadge(dateInput, "royhati_auto_loan_badge", "");
        return;
      }
      const loans = readArr("oikko_loans");
      const loan = loans.find(l => normId(l.loanId || l.id) === lid || getMemberIds(l).includes(lid));
      if (!loan) return;
      const info = calcNextLoanInfo(loan);
      dateInput.value = info.nextDate;
      injectBadge(
        dateInput,
        "royhati_auto_loan_badge",
        "অটো কিস্তি হিসাব: পরিশোধ <b>" + info.paidCount + "টি</b> | পরবর্তী: <b>কিস্তি " + info.nextWeekNum + "</b> (" + info.nextDate + ", " + info.dayName + ") | বাকি কিস্তি: <b>" + info.remainingInstallments + "টি</b> (৳" + info.dueAmount + ")"
      );
    }

    loanSel.addEventListener("change", applyAuto);
    setTimeout(applyAuto, 250);
  }

  function setupBulkSavingsPage() {
    const tbody = document.getElementById("bulkMembersBody");
    if (!tbody) return;
    const members = readArr("oikko_members");
    if (!members.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#666;padding:10px;">কোনো সক্রিয় সদস্য পাওয়া যায়নি।</td></tr>';
      return;
    }

    tbody.innerHTML = members.map((m, idx) => {
      const mid = String(m.memberId || m.rollNo || m.id || "").trim();
      const name = m.fullName || m.name || mid;
      const shares = Number(m.shares || m.shareCount || 1);
      const amt = Number(m.weeklyAmount || (shares * 50) || 50);
      const info = calcNextSavingInfo(m);
      return `<tr data-member-id="${mid}">
        <td style="text-align:center;"><input type="checkbox" class="bulk-chk" data-id="${mid}" checked> ${idx + 1}</td>
        <td><b>${name}</b><br><span style="font-size:10px;color:#0f5132;">(${mid})</span></td>
        <td style="text-align:center;font-size:10px;">${info.joinDate}</td>
        <td>
          <span class="week-badge">সপ্তাহ ${info.nextWeekNum} (${info.dayName})</span>
          <input type="date" class="bulk-date" data-id="${mid}" value="${info.nextDate}">
        </td>
        <td><input type="number" class="bulk-amt" data-id="${mid}" value="${amt}" data-locked-amount="${amt}"></td>
      </tr>`;
    }).join("");
  }

  function setupDefaultersSummary() {
    const target = document.querySelector("table") || document.body;
    const members = readArr("oikko_members");
    const loans = readArr("oikko_loans");
    const defaulters = [];

    members.forEach(m => {
      const mid = String(m.memberId || m.rollNo || m.id || "").trim();
      const sInfo = calcNextSavingInfo(m);
      const mIds = getMemberIds(m);
      const activeLoan = loans.find(l => getMemberIds(l).some(id => mIds.includes(id)) && String(l.status || "active") !== "closed" && Number(l.dueAmount ?? l.remaining ?? 0) > 0);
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
      const targetNorm = normId(mid);
      const members = readArr("oikko_members");
      const m = members.find(x => getMemberIds(x).includes(targetNorm)) || { memberId: mid, admissionDate: DEFAULT_START };
      const sInfo = calcNextSavingInfo(m);
      const mIds = getMemberIds(m);
      const loans = readArr("oikko_loans").filter(l => getMemberIds(l).some(id => mIds.includes(id)));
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
  window.addEventListener("storage", function (e) {
    if (!e || !e.key || /oikko_savings|oikko_members|oikko_loans|oikko_repayments/i.test(e.key)) init();
  });
})();
