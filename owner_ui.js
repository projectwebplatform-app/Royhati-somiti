(function(){
  const S = window.OikkoSecurity;
  if (!S) return;

  window.__mountOwnerBar = function(sess, onLogout){
    if (document.getElementById("secBarBtn")) return;
    const b = document.createElement("button");
    b.id = "secBarBtn"; b.type = "button";
    b.innerText = "🛡️ " + sess.admin.fullName + " (" + sess.admin.role + ")";
    b.style.cssText = "position:fixed;bottom:12px;left:12px;z-index:99990;background:#14532d;color:#fff;border:2px solid #86efac;padding:7px 11px;border-radius:999px;font-size:12px;font-weight:bold;cursor:pointer;";
    b.onclick = () => openDrawer(sess, onLogout);
    document.body.appendChild(b);
  };

  function openDrawer(sess, onLogout){
    const st = S.getState(), isOwner = sess.admin.role === "OWNER";
    const pending = st.devices.filter(d => d.status === "PENDING" || d.status === "PENDING_REGISTRATION");
    const approved = st.devices.filter(d => d.status === "APPROVED");
    const hist = st.devices.filter(d => d.status === "REJECTED" || d.status === "REVOKED");
    let p = document.getElementById("secDrawer");
    if (!p){ p = document.createElement("div"); p.id = "secDrawer"; p.style.cssText = "position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,0.65);overflow:auto;padding:14px;"; document.body.appendChild(p); }
    p.innerHTML = `
      <div style="max-width:740px;margin:0 auto;background:#fff;color:#111;border-radius:12px;padding:16px;font-size:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e5e7eb;padding-bottom:8px;">
          <div><b>${sess.admin.fullName}</b> (${sess.admin.adminId}) — ${sess.admin.mobile}</div>
          <div style="display:flex;gap:6px;">
            <button id="dOut" style="padding:5px 10px;border:none;border-radius:6px;background:#dc2626;color:#fff;font-weight:bold;">লগআউট</button>
            <button id="dCls" style="padding:5px 10px;border:none;border-radius:6px;background:#374151;color:#fff;font-weight:bold;">বন্ধ</button>
          </div>
        </div>
        ${isOwner ? `
          <h4 style="margin:10px 0 4px;">অ্যাডমিন ইনভিটেশন কোড (একবার ব্যবহারযোগ্য)</h4>
          <div style="background:#f0fdf4;border:1px solid #86efac;padding:8px;border-radius:6px;margin-bottom:8px;">
            <div id="invBoxList">
              ${(S.getAvailableInvites ? S.getAvailableInvites() : []).map((c) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px dashed #bbf7d0;gap:6px;">
                <span><b>${c.roleTitle}</b> — <span style="letter-spacing:2px;font-weight:bold;color:#14532d;">••••••••••••</span></span>
                <button type="button" class="cpCodeBtn" data-c="${c.code}" style="padding:4px 10px;border:none;border-radius:4px;background:#15803d;color:#fff;font-size:11px;font-weight:bold;">কপি</button>
              </div>`).join("") || "সব কোড ব্যবহৃত হয়ে গেছে।"}
            </div>
          </div>
          <h4 style="margin:10px 0 4px;">Pending Device Requests (${pending.length})</h4>
          ${pending.map(r => `<div style="background:#fffbeb;border:1px solid #fde68a;padding:8px;border-radius:6px;margin-bottom:6px;">
            <div><b>নাম:</b> ${r.adminName} | <b>Admin ID:</b> ${r.adminId}</div>
            <div><b>ডিভাইস:</b> ${r.deviceType} | <b>ব্রাউজার:</b> ${r.browser} | <b>সময়:</b> ${new Date(r.requestedAt).toLocaleString("bn-BD")}</div>
            <div style="margin-top:6px;display:flex;gap:6px;">
              <button class="rv" data-id="${r.requestId}" data-d="ACCEPT" style="padding:4px 10px;border:none;border-radius:4px;background:#15803d;color:#fff;">Accept</button>
              <button class="rv" data-id="${r.requestId}" data-d="REJECT" style="padding:4px 10px;border:none;border-radius:4px;background:#b91c1c;color:#fff;">Reject</button>
            </div>
          </div>`).join("") || "কোনো পেন্ডিং অনুরোধ নেই।"}
          <h4 style="margin:10px 0 4px;">Approved Devices (${approved.length})</h4>
          ${approved.map(d => `<div style="background:#f0fdf4;border:1px solid #bbf7d0;padding:6px 8px;border-radius:6px;margin-bottom:4px;display:flex;justify-content:space-between;align-items:center;">
            <span><b>${d.adminName}</b> (${d.adminId}) — ${d.deviceType} / ${d.browser}</span>
            <button class="rk" data-id="${d.requestId}" style="padding:4px 8px;border:none;border-radius:4px;background:#dc2626;color:#fff;">বাতিল</button>
          </div>`).join("")}
          <h4 style="margin:10px 0 4px;">বৈধ NID কার্ড Registry যুক্ত করুন</h4>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <input id="nNum" placeholder="NID নম্বর" style="padding:6px;border:1px solid #ccc;border-radius:4px;">
            <input id="nNam" placeholder="পূর্ণ নাম" style="padding:6px;border:1px solid #ccc;border-radius:4px;">
            <input type="date" id="nDob" style="padding:6px;border:1px solid #ccc;border-radius:4px;">
            <button id="nAdd" style="padding:6px 10px;border:none;border-radius:4px;background:#14532d;color:#fff;">সেভ</button>
          </div>
        ` : ""}
        <h4 style="margin:10px 0 4px;">নিবন্ধিত অ্যাডমিন অ্যাকাউন্ট (সাময়িক বন্ধ / ডিলিট)</h4>
          <div id="adminAccListBox" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;padding:8px;margin-bottom:8px;">
            ${(S.getAdminsList?S.getAdminsList():[]).map(a => `<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px dashed #cbd5e1;gap:6px;">
              <div>
                <b>${a.fullName}</b> (${a.adminId}) — ${a.mobile}<br>
                <span style="color:${a.status==='SUSPENDED'?'#b45309':'#15803d'};font-weight:bold;">অবস্থা: ${a.status==='SUSPENDED'?'সাময়িক বন্ধ':'সক্রিয়'}</span>
              </div>
              ${a.role !== 'OWNER' ? `<div style="display:flex;gap:4px;">
                <button type="button" class="spAdmBtn" data-id="${a.adminId}" style="padding:4px 8px;border:none;border-radius:4px;background:#d97706;color:#fff;font-size:11px;font-weight:bold;">${a.status==='SUSPENDED'?'চালু করুন':'সাময়িক বন্ধ'}</button>
                <button type="button" class="dlAdmBtn" data-id="${a.adminId}" style="padding:4px 8px;border:none;border-radius:4px;background:#dc2626;color:#fff;font-size:11px;font-weight:bold;">ডিলিট</button>
              </div>` : `<span style="font-size:11px;color:#6b7280;">Owner</span>`}
            </div>`).join("") || "কোনো অ্যাডমিন নেই।"}
          </div>
          <h4 style="margin:10px 0 4px;">Rejected / Revoked History (${hist.length})</h4>
        <div style="max-height:110px;overflow:auto;border:1px solid #e5e7eb;padding:6px;border-radius:6px;">
          ${hist.map(h => `<div>[${h.status}] ${h.adminName} (${h.adminId}) — ${h.deviceType} (${h.browser})</div>`).join("") || "নেই"}
        </div>
        <h4 style="margin:10px 0 4px;">Activity Log (${st.logs.length})</h4>
        <div style="max-height:160px;overflow:auto;background:#111827;color:#e5e7eb;padding:8px;border-radius:6px;font-size:11px;">
          ${st.logs.slice(0,25).map(l => `<div style="border-bottom:1px solid #1f2937;padding:4px 0;">
            <b>[${l.actionType}]</b> ${l.moduleName} — ${l.adminName} (${l.adminId}) | ${new Date(l.time).toLocaleString("bn-BD")}
            <div>Old: ${JSON.stringify(l.oldVal)} | New: ${JSON.stringify(l.newVal)}</div>
          </div>`).join("")}
        </div>
      </div>`;
    dCls.onclick = () => p.remove();
    dOut.onclick = () => { S.logout(); p.remove(); onLogout(); };
    p.querySelectorAll(".rv").forEach(b => b.onclick = () => { S.reviewRequest(b.dataset.id, b.dataset.d); openDrawer(S.getActiveSession(), onLogout); });
    p.querySelectorAll(".rk").forEach(b => b.onclick = () => { const r = S.revokeDeviceAccess(b.dataset.id); if(!r.ok) alert(r.message); openDrawer(S.getActiveSession(), onLogout); });
    const gBtn = document.getElementById("genInvBtn");
    if (gBtn) gBtn.onclick = () => { const r = S.generateInviteCode(document.getElementById("invLabel").value); if(!r.ok) alert(r.message); openDrawer(S.getActiveSession(), onLogout); };
    p.querySelectorAll(".cpInv").forEach(b => b.onclick = () => { try{ navigator.clipboard.writeText(b.dataset.c); }catch(e){} alert("কোড কপি হয়েছে: " + b.dataset.c); });
    const mkB = document.getElementById("mkInvBtn");
    if (mkB) mkB.onclick = () => { const r = S.createOneTimeInvite(document.getElementById("invRoleSel").value); if(!r.ok) alert(r.message); openDrawer(S.getActiveSession(), onLogout); };
    p.querySelectorAll(".cpCodeBtn").forEach(b => b.onclick = () => { try{ navigator.clipboard.writeText(b.dataset.c); }catch(e){} alert("কোড কপি হয়েছে: " + b.dataset.c); });
    const nAdd = document.getElementById("nAdd");
          <div id="savedNidListBox" style="margin-top:6px;background:#f9fafb;border:1px solid #d1d5db;border-radius:6px;padding:6px;max-height:130px;overflow:auto;">
            <div style="font-weight:bold;margin-bottom:4px;">সেভকৃত বৈধ NID কার্ডসমূহ (${(S.getNidList?S.getNidList():[]).length}):</div>
            ${(S.getNidList?S.getNidList():[]).map(r => `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px dashed #e5e7eb;gap:6px;">
              <span><b>${r.nid}</b> — ${r.fullName} (${r.dob || ""})</span>
              <button type="button" class="delNidBtn" data-nid="${r.nid}" style="padding:2px 7px;border:none;border-radius:4px;background:#dc2626;color:#fff;font-size:10px;">মুছুন</button>
            </div>`).join("") || "এখনো কোনো NID কার্ড সেভ করা হয়নি।"}
          </div>
    if (nAdd) nAdd.onclick = () => { const r = S.addVerifiedNidEntry(nNum.value, nNam.value, nDob.value); alert(r.ok ? "NID সংরক্ষিত।" : r.message); };
  }
})();
