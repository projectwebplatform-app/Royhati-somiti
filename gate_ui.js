/* ROYHATI_PASSBOOK_DIRECT_VIEW_V40 */
if (!/passbook\.html|[?&](member|roll|id|code|passbook)=/i.test((location.pathname||"") + (location.search||""))) {
(function(){
  const S = window.OikkoSecurity;
  if (!S) return;

  window.__mountAuthGate = function(onDone){
    if (document.getElementById("secGateBox")) return;
    const hasOwner = S.getState().admins.some(a => a.role === "OWNER" && a.status === "APPROVED");
    const box = document.createElement("div");
    box.id = "secGateBox";
    box.style.cssText = "position:fixed;inset:0;z-index:999999;background:#0f291e;color:#111;display:flex;align-items:center;justify-content:center;padding:14px;overflow:auto;";
    box.innerHTML = `
      <div style="width:100%;max-width:460px;max-height:92vh;overflow:auto;background:#fff;border-radius:12px;padding:18px;">
        <div style="background:#14532d;color:#fff;padding:10px 12px;border-radius:8px;margin-bottom:12px;font-weight:bold;">
          ঐক্য সঞ্চয় ও উন্নয়ন সমিতি — Official Security Access
        </div>
        <div style="display:flex;gap:6px;margin-bottom:10px;">
          <button type="button" id="tLg" style="flex:1;padding:7px;border:none;border-radius:6px;background:#15803d;color:#fff;font-weight:bold;">লগইন</button>
          <button type="button" id="tRg" style="flex:1;padding:7px;border:1px solid #ccc;border-radius:6px;background:#f3f4f6;font-weight:bold;">রেজিস্ট্রেশন</button>
          <button type="button" id="tRc" style="padding:7px 9px;border:1px solid #ccc;border-radius:6px;background:#fef3c7;font-weight:bold;">Recovery</button>
        </div>
        <div id="gMsg" style="display:none;padding:8px;border-radius:6px;margin-bottom:10px;font-size:12px;font-weight:bold;"></div>

        <form id="fLg" style="display:flex;flex-direction:column;gap:8px;">
          <label style="font-size:12px;font-weight:bold;">মোবাইল নম্বর</label>
          <input id="lMob" required placeholder="01XXXXXXXXX" style="padding:9px;border:1px solid #ccc;border-radius:6px;">
          <label style="font-size:12px;font-weight:bold;">পাসওয়ার্ড</label>
          <input type="password" id="lPw" required placeholder="পাসওয়ার্ড" style="padding:9px;border:1px solid #ccc;border-radius:6px;">
          <button type="submit" style="padding:10px;border:none;border-radius:6px;background:#14532d;color:#fff;font-weight:bold;">প্রবেশ করুন</button>
        </form>

        <form id="fRg" style="display:none;flex-direction:column;gap:7px;font-size:12px;">
          <label style="font-weight:bold;">পূর্ণ নাম (NID অনুযায়ী) *</label>
          <input id="rNm" required placeholder="পূর্ণ নাম" style="padding:8px;border:1px solid #ccc;border-radius:6px;">
          <label style="font-weight:bold;">পিতার নাম *</label>
          <input id="rFn" required placeholder="পিতার নাম" style="padding:8px;border:1px solid #ccc;border-radius:6px;">
          <label style="font-weight:bold;">মাতার নাম *</label>
          <input id="rMn" required placeholder="মাতার নাম" style="padding:8px;border:1px solid #ccc;border-radius:6px;">
          <label style="font-weight:bold;">মোবাইল নম্বর *</label>
          <input id="rMb" required placeholder="01XXXXXXXXX" style="padding:8px;border:1px solid #ccc;border-radius:6px;">
          <label style="font-weight:bold;">NID নম্বর (১০, ১৩ বা ১৭ ডিজিট) *</label>
          <input id="rNd" required placeholder="NID নম্বর" style="padding:8px;border:1px solid #ccc;border-radius:6px;">
          <label style="font-weight:bold;">জন্ম তারিখ *</label>
          <input type="date" id="rDb" required style="padding:8px;border:1px solid #ccc;border-radius:6px;">
          <label style="font-weight:bold;">বর্তমান ঠিকানা *</label>
          <input id="rAd" required placeholder="গ্রাম / ডাকঘর / থানা / জেলা" style="padding:8px;border:1px solid #ccc;border-radius:6px;">
          <label style="font-weight:bold;">শক্তিশালী পাসওয়ার্ড (অক্ষর+সংখ্যা, ৮+) *</label>
          <input type="password" id="rPw" required placeholder="পাসওয়ার্ড" style="padding:8px;border:1px solid #ccc;border-radius:6px;">
          ${hasOwner ? '<label style="font-weight:bold;">Owner Invitation Code *</label><input id="rIv" required placeholder="Invitation Code" style="padding:8px;border:1px solid #ccc;border-radius:6px;">' : ''}
          <button type="submit" style="margin-top:4px;padding:10px;border:none;border-radius:6px;background:#15803d;color:#fff;font-weight:bold;">রেজিস্ট্রেশন সম্পন্ন করুন</button>
        </form>

        <form id="fRc" style="display:none;flex-direction:column;gap:8px;">
          <input id="cKy" required placeholder="Owner Recovery Key" style="padding:8px;border:1px solid #ccc;border-radius:6px;">
          <input type="password" id="cPw" required placeholder="নতুন শক্তিশালী পাসওয়ার্ড" style="padding:8px;border:1px solid #ccc;border-radius:6px;">
          <button type="submit" style="padding:10px;border:none;border-radius:6px;background:#b45309;color:#fff;font-weight:bold;">রিকভার করুন</button>
        </form>
      </div>`;
    document.body.appendChild(box);
    const msg = document.getElementById("gMsg"), fLg = document.getElementById("fLg"), fRg = document.getElementById("fRg"), fRc = document.getElementById("fRc");
    const say = (ok, t) => { msg.style.display="block"; msg.style.background=ok?"#dcfce7":"#fee2e2"; msg.style.color=ok?"#166534":"#991b1b"; msg.innerText=t; };
    document.getElementById("tLg").onclick = () => { fLg.style.display="flex"; fRg.style.display="none"; fRc.style.display="none"; msg.style.display="none"; };
    document.getElementById("tRg").onclick = () => { fLg.style.display="none"; fRg.style.display="flex"; fRc.style.display="none"; msg.style.display="none"; };
    document.getElementById("tRc").onclick = () => { fLg.style.display="none"; fRg.style.display="none"; fRc.style.display="flex"; msg.style.display="none"; };
    fLg.onsubmit = e => { e.preventDefault(); const r = S.login({ mobile:lMob.value, password:lPw.value }); if (r.ok){ box.remove(); sessionStorage.setItem("royhati_verified_tab_session", "ACTIVE"); onDone(); } else say(false, r.message); };
    fRg.onsubmit = e => {
      e.preventDefault();
      const iv = document.getElementById("rIv");
      const r = S.register({
        fullName: rNm.value,
        fatherName: rFn.value,
        motherName: rMn.value,
        mobile: rMb.value,
        nid: rNd.value,
        dob: rDb.value,
        address: rAd.value,
        password: rPw.value,
        inviteCode: iv ? iv.value : ""
      });
      say(r.ok, r.message);
      if (r.ok && !r.pending) setTimeout(()=>{ box.remove(); sessionStorage.setItem("royhati_verified_tab_session", "ACTIVE"); onDone(); }, 400);
    };
    fRc.onsubmit = e => { e.preventDefault(); const r = S.recoverOwnerAccount(cKy.value, cPw.value); say(r.ok, r.message); if (r.ok) setTimeout(()=>{ box.remove(); sessionStorage.setItem("royhati_verified_tab_session", "ACTIVE"); onDone(); }, 400); };
  };
})();





/* royhati_strict_gate_v2 */
(function () {
  var S = window.OikkoSecurity;
  var root = document.documentElement;

  function hasOwnerExists() {
    if (!S || typeof S.getState !== "function") return false;
    try {
      var st = S.getState();
      var list = (st && st.admins) || [];
      return list.some(function (a) {
        return a && a.role === "OWNER" && a.status === "APPROVED";
      });
    } catch (e) {
      return false;
    }
  }

  function hasValidApprovedSession() {
    if (!S || typeof S.getActiveSession !== "function") return false;
    try {
      var sess = S.getActiveSession();
      if (!sess || typeof sess !== "object") return false;
      var role = sess.role || (sess.admin && sess.admin.role);
      var status = sess.status || (sess.admin && sess.admin.status);
      var id = sess.uid || sess.id || sess.adminId || sess.mobile || (sess.admin && (sess.admin.adminId || sess.admin.mobile));
      if (!id) return false;
      if (role === "OWNER" && status === "APPROVED") return true;
      return status === "APPROVED";
    } catch (e) {
      return false;
    }
  }

  function enhanceGateForm() {
    var box = document.getElementById("secGateBox");
    if (!box) return;
    var invInput = document.getElementById("rIv");
    var regForm = document.getElementById("fRg");
    var msgBox = document.getElementById("gMsg");
    var ownerExists = hasOwnerExists();

    if (invInput && invInput.parentElement) {
      if (!ownerExists) {
        invInput.required = false;
        invInput.placeholder = "প্রথম মেইন অ্যাডমিনের জন্য ইনভিটেশন কোড লাগবে না";
        invInput.parentElement.style.display = "none";
      } else {
        invInput.required = false;
        invInput.placeholder = "ইনভিটেশন কোড লিখুন";
        invInput.parentElement.style.display = "block";
      }
    }

    if (regForm && !regForm.dataset.strictBound) {
      regForm.dataset.strictBound = "1";
      regForm.addEventListener("submit", function (e) {
        var pwEl = document.getElementById("rPw");
        var nidEl = document.getElementById("rNd");
        var nameEl = document.getElementById("rNm");
        var dobEl = document.getElementById("rDb");
        var pw = pwEl ? pwEl.value : "";

        // কঠিন পাসওয়ার্ড যাচাই (কমপক্ষে ৮ অক্ষর, বড় হাতের অক্ষর, ছোট হাতের অক্ষর, সংখ্যা ও বিশেষ চিহ্ন)
        var strongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*d)(?=.*[^A-Za-z0-9]).{8,}$/;
        if (!strongRegex.test(pw)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (msgBox) {
            msgBox.style.display = "block";
            msgBox.style.background = "#fee2e2";
            msgBox.style.color = "#991b1b";
            msgBox.innerText = "কঠিন পাসওয়ার্ড দিন: অন্তত ৮ অক্ষর, ১টি বড় হাতের অক্ষর, ১টি ছোট হাতের অক্ষর, ১টি সংখ্যা ও ১টি চিহ্ন (@, #, $ ইত্যাদি) থাকতে হবে।";
          }
          return;
        }

        // প্রথম মেইন অ্যাডমিন ছাড়া বাকিদের ক্ষেত্রে NID রেজিস্ট্রি ও ইনভিটেশন কোড বাধ্যতামূলক
        if (hasOwnerExists()) {
          var ivVal = invInput ? invInput.value.trim() : "";
          var nidVal = nidEl ? nidEl.value.trim() : "";
          var st = S && typeof S.getState === "function" ? S.getState() : {};
          var regList = st.nidRegistry || [];
          var nidMatched = regList.some(function (item) {
            if (typeof item === "string") return item.trim() === nidVal;
            var recNid = String((item && (item.nid || item.number || item.id)) || "").trim();
            var recName = String((item && (item.fullName || item.name)) || "").trim();
            var recDob = String((item && item.dob) || "").trim();
            var nameOk = !recName || !nameEl || recName === nameEl.value.trim();
            var dobOk = !recDob || !dobEl || recDob === dobEl.value.trim();
            return recNid === nidVal && nameOk && dobOk;
          });

          if (!ivVal || !nidMatched) {
            e.preventDefault();
            e.stopImmediatePropagation();
            if (msgBox) {
              msgBox.style.display = "block";
              msgBox.style.background = "#fee2e2";
              msgBox.style.color = "#991b1b";
              msgBox.innerText = "রেজিস্ট্রেশন ব্যর্থ: বৈধ ইনভিটেশন কোড এবং মেইন অ্যাডমিনের NID তালিকায় নিবন্ধিত NID নম্বর আবশ্যক।";
            }
          }
        }
      }, true);
    }
  }

  function syncStrictAuth() {
    var valid = hasValidApprovedSession();
    if (!valid) {
      root.classList.add("royhati-sec-locked");
      if (typeof window.__mountAuthGate === "function") {
        window.__mountAuthGate(function () {
          syncStrictAuth();
        });
      }
      enhanceGateForm();
    } else {
      root.classList.remove("royhati-sec-locked");
      var g = document.getElementById("secGateBox");
      if (g) g.remove();
      if (typeof window.__mountOwnerBar === "function") {
        try {
          var sess = S.getActiveSession();
          window.__mountOwnerBar(sess, syncStrictAuth);
        } catch (e) {}
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", syncStrictAuth);
  } else {
    syncStrictAuth();
  }
  window.addEventListener("load", syncStrictAuth);
  setInterval(syncStrictAuth, 500);
})();


/* royhati_logout_clean_v4 */
window.addEventListener("click", function(e){
  const btn = e.target && e.target.closest("button, a");
  if(!btn) return;
  const t = (btn.innerText || btn.textContent || "").trim();
  if(/লগআউট|logout/i.test(t)){
    try { sessionStorage.removeItem("royhati_verified_tab_session"); localStorage.removeItem("oikko_active_session"); } catch(err){}
    setTimeout(() => { if(typeof window.showGate === "function") window.showGate(); }, 80);
  }
});
