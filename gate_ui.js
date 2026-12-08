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
    fLg.onsubmit = e => { e.preventDefault(); const r = S.login({ mobile:lMob.value, password:lPw.value }); if (r.ok){ box.remove(); onDone(); } else say(false, r.message); };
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
      if (r.ok && !r.pending) setTimeout(()=>{ box.remove(); onDone(); }, 400);
    };
    fRc.onsubmit = e => { e.preventDefault(); const r = S.recoverOwnerAccount(cKy.value, cPw.value); say(r.ok, r.message); if (r.ok) setTimeout(()=>{ box.remove(); onDone(); }, 400); };
  };
})();



/* royhati_oikko_mount_auth_v1 */
(function () {
  function setDashboardLocked(locked) {
    var styleId = "royhati_gate_visibility_style";
    var st = document.getElementById(styleId);
    if (!st) {
      st = document.createElement("style");
      st.id = styleId;
      document.head.appendChild(st);
    }
    if (locked) {
      st.textContent = "body > :not(#secSatellite):not(script):not(style) { visibility: hidden !important; } #secSatellite { visibility: visible !important; display: flex !important; position: fixed !important; inset: 0 !important; z-index: 999999 !important; }";
    } else {
      st.textContent = "#secSatellite { z-index: 999999 !important; }";
    }
  }

  function hasValidSession() {
    var S = window.OikkoSecurity;
    if (!S || typeof S.getActiveSession !== "function") return false;
    try {
      var sess = S.getActiveSession();
      if (!sess || typeof sess !== "object") return false;
      if (sess.ok === false || sess.valid === false || sess.loggedIn === false) return false;
      return Boolean(
        sess.loggedIn === true ||
        sess.authenticated === true ||
        sess.uid ||
        sess.id ||
        sess.userId ||
        sess.username ||
        sess.user ||
        sess.nid ||
        sess.role ||
        (sess.admin && (sess.admin.uid || sess.admin.role || sess.admin.username))
      );
    } catch (e) {
      return false;
    }
  }

  function runGateSync() {
    var valid = hasValidSession();
    if (!valid) {
      setDashboardLocked(true);
      if (typeof window.__mountAuthBox === "function") {
        window.__mountAuthBox(function () {
          runGateSync();
        });
      }
      var box = document.getElementById("secSatellite");
      if (box) {
        box.style.display = "flex";
        box.style.visibility = "visible";
        box.style.zIndex = "999999";
      }
    } else {
      setDashboardLocked(false);
      var box = document.getElementById("secSatellite");
      if (box) box.remove();
      if (typeof window.__mountOwnerBar === "function") {
        try {
          var sess = window.OikkoSecurity.getActiveSession();
          window.__mountOwnerBar(sess, runGateSync);
        } catch (e) {}
      }
    }
  }

  if (typeof window.__mountAuthGate !== "function") {
    window.__mountAuthGate = function (cb) {
      runGateSync();
      if (typeof cb === "function") cb();
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runGateSync);
  } else {
    runGateSync();
  }
  window.addEventListener("load", runGateSync);
  setInterval(runGateSync, 500);
})();
