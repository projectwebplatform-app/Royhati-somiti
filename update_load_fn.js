const fs = require("fs");
let pb = fs.readFileSync("passbook.html", "utf8");

pb = pb.replace(/<script\b[^>]*>[\s\S]*?royhati_pb_v48[\s\S]*?<\/script>/gi, "");

const startIdx = pb.indexOf("function loadSelectedMemberPassbook()");
const endIdx = pb.indexOf("function sharePassbookLink()");

if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
  console.error("Could not locate loadSelectedMemberPassbook boundaries");
  process.exit(1);
}

const newFn = `function loadSelectedMemberPassbook() {
  const sel = document.getElementById("globalMemberSelect");
  const memberId = sel ? String(sel.value || "").trim() : "";
  const cards = ["profileCard","statsGridContainer","loanDetailsContainer","adminControlsContainer","historySectionContainer"];

  const digits = (v) => String(v || "").replace(/[০-৯]/g, c => "০১২৩৪৫৬৭৮৯".indexOf(c)).replace(/[^0-9]/g, "").trim();
  const isSuper = (m) => {
    if (!m || typeof m !== "object") return false;
    const mob = digits(m.mobile || m.phone || "");
    const nm = String(m.fullName || m.name || m.memberName || "").toUpperCase();
    return mob === "01774609182" || nm.includes("ABDUR SOBUR") || nm.includes("আব্দুস সবুর");
  };

  let members = [];
  try { members = JSON.parse(localStorage.getItem("oikko_members") || "[]"); } catch (e) { members = []; }
  if (!Array.isArray(members)) members = [];
  members = members.filter(m => m && typeof m === "object" && !isSuper(m));

  if (!memberId) {
    cards.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = "none";
    });
    return;
  }

  const targetDigits = digits(memberId);
  let currentMember = members.find((m, i) => {
    const ids = [m.memberId, m.id, m.roll, m.rollNo, String(i)].filter(Boolean).map(String);
    const mob = digits(m.mobile || m.phone || "");
    return ids.includes(memberId) || (targetDigits && mob === targetDigits);
  });

  if (!currentMember && members.length) {
    currentMember = members[0];
  }

  if (!currentMember) {
    cards.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = "none";
    });
    return;
  }

  currentMemberId = String(currentMember.memberId || currentMember.id || memberId);

  cards.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = id === "statsGridContainer" ? "grid" : "block";
  });

  const setText = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  setText("pName", currentMember.fullName || currentMember.name || currentMember.memberName || "সদস্য");
  setText("pId", currentMemberId);
  setText("pMobile", currentMember.mobile || currentMember.phone || "");
  setText("pAdmDate", currentMember.admissionDate || "০২-১০-২০২৬");
  setText("pDob", currentMember.dob || currentMember.birthRegNo || "পর্যায়ক্রমে");
  setText("pStatus", currentMember.status || "সক্রিয়");

  let savingsList = [];
  try { savingsList = JSON.parse(localStorage.getItem("oikko_savings") || "[]"); } catch (e) { savingsList = []; }
  if (!Array.isArray(savingsList)) savingsList = [];

  const memberName = String(currentMember.fullName || currentMember.name || "").trim();
  const memberSavings = savingsList.filter(s => {
    if (!s || typeof s !== "object") return false;
    const matchId = s.memberId && String(s.memberId) === currentMemberId;
    const matchName = memberName && s.memberName && String(s.memberName).trim() === memberName;
    const active = !s.status || !String(s.status).includes("বাতিল");
    return (matchId || matchName) && active;
  });

  let totalSav = 0;
  const combinedHistory = [];
  memberSavings.forEach(s => {
    const amt = parseFloat(s.amount) || 0;
    totalSav += amt;
    combinedHistory.push({
      date: s.depositDate || "তারিখ নেই",
      desc: s.weekName || "সঞ্চয় জমা",
      amount: "৳" + amt.toLocaleString(),
      category: s.collector || s.payMethod || "হিসাব"
    });
  });

  let passbookLogs = [];
  try { passbookLogs = JSON.parse(localStorage.getItem("oikko_passbook_logs") || "[]"); } catch (e) { passbookLogs = []; }
  if (!Array.isArray(passbookLogs)) passbookLogs = [];

  passbookLogs
    .filter(l => l && String(l.memberId) === currentMemberId)
    .forEach(l => {
      const logAmt = parseFloat(l.amount) || 0;
      combinedHistory.push({
        date: l.date || "তারিখ নেই",
        desc: l.desc || "লেনদেন",
        amount: "৳" + logAmt.toLocaleString(),
        category: l.category || "পাসবুক"
      });
    });

  const tbody = document.getElementById("passbookTableBody");
  if (tbody) {
    if (combinedHistory.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" style="color:#777;">কোনো লেনদেন পাওয়া যায়নি।</td></tr>';
    } else {
      combinedHistory.sort((a, b) => new Date(b.date) - new Date(a.date));
      tbody.innerHTML = combinedHistory.map(row =>
        '<tr><td>' + row.date + '</td><td>' + row.desc + '</td><td>' + row.amount + '</td><td>' + row.category + '</td></tr>'
      ).join("");
    }
  }

  setText("totalSavingsAmount", "৳" + totalSav.toLocaleString());

  const sp = new URLSearchParams(location.search);
  const adm = document.getElementById("adminControlsContainer");
  if (sp.get("passbook_view") === "1" || sp.get("pb_member")) {
    if (adm) adm.style.display = "none";
    if (sel) sel.disabled = true;
    document.querySelectorAll("a, button").forEach(el => {
      const t = (el.innerText || el.textContent || "").trim();
      if (/ড্যাশবোর্ড|dashboard|লগআউট|logout|অ্যাডমিন কন্ট্রোল/i.test(t)) el.style.display = "none";
    });
  }
}

`;

pb = pb.slice(0, startIdx) + newFn + pb.slice(endIdx);
fs.writeFileSync("passbook.html", pb, "utf8");
console.log("Updated loadSelectedMemberPassbook cleanly in passbook.html");
