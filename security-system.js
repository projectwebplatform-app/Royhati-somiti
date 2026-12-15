/* ROYHATI_PASSBOOK_DIRECT_VIEW_V40 */
if (!/passbook\.html|[?&](member|roll|id|code|passbook)=/i.test((location.pathname||"") + (location.search||""))) {
(function(){
  const K = {
    ADMINS: "oikko_sec_admins_v1",
    DEVICES: "oikko_sec_devices_v1",
    LOGS: "oikko_sec_logs_v1",
    NID_DB: "oikko_sec_nid_registry_v1",
    CONFIG: "oikko_sec_config_v1",
    SESSION: "oikko_sec_session_v1",
    FAILS: "oikko_sec_login_fails_v1"
  };
  const rJ = (k, fb) => { try { const v = JSON.parse(localStorage.getItem(k)||"null"); return v!==null?v:fb; } catch(e){ return fb; } };
  const wJ = (k, v) => localStorage.setItem(k, JSON.stringify(v));

  function hashStr(s){
    s = String(s||"");
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    for (let i=0;i<s.length;i++){
      const c = s.charCodeAt(i);
      h1 ^= c; h1 = Math.imul(h1, 0x01000193);
      h2 ^= (c+i); h2 = Math.imul(h2, 0x85ebca6b);
    }
    return "H_"+(h1>>>0).toString(16).padStart(8,"0")+(h2>>>0).toString(16).padStart(8,"0");
  }

  function devInfo(){
    const ua = navigator.userAgent || "Unknown";
    const devType = /Mobile|Android|iPhone|iPad/i.test(ua) ? "Mobile/Tablet" : "Desktop/Laptop";
    let browser = "Browser";
    if (/Edg\//i.test(ua)) browser = "Edge";
    else if (/OPR|Opera/i.test(ua)) browser = "Opera";
    else if (/Chrome|CriOS/i.test(ua)) browser = "Chrome";
    else if (/Firefox|FxiOS/i.test(ua)) browser = "Firefox";
    else if (/Safari/i.test(ua)) browser = "Safari";
    let devId = localStorage.getItem("oikko_device_uid");
    if (!devId){
      devId = "DEV-"+Date.now().toString(36).toUpperCase()+"-"+Math.random().toString(36).slice(2,5).toUpperCase();
      localStorage.setItem("oikko_device_uid", devId);
    }
    return { deviceId: devId, deviceType: devType, browser };
  }

  function seedNid(){
    const ex = rJ(K.NID_DB, null);
    if (Array.isArray(ex) && ex.length) return ex;
    const out = [];
    try {
      const ms = JSON.parse(localStorage.getItem("oikko_members")||"[]");
      ms.forEach(m => {
        const nid = String(m.nid||m.nidNo||m.nationalId||"").trim();
        const fullName = String(m.fullName||m.name||"").trim();
        const dob = String(m.dob||m.birthDate||m.dateOfBirth||"").trim();
        if (nid && fullName) out.push({ nid, fullName, dob });
      });
    } catch(e){}
    wJ(K.NID_DB, out);
    return out;
  }

  function cfg(){
    let c = rJ(K.CONFIG, null);
    if (!c){
      c = { inviteHash: hashStr("RMOSDA@02.10.2026"), recHash: hashStr("ROYHATI-RECOVERY-999"), ttl: 86400000 };
      wJ(K.CONFIG, c);
    }
    seedNid();
    return c;
  }

  function checkNid(nid, fullName, dob){
    const n = String(nid||"").replace(/[^0-9]/g,"").trim();
    const nm = String(fullName||"").replace(/\s+/g," ").trim();
    const d = String(dob||"").trim();
    if (![10,13,17].includes(n.length) || nm.length < 2 || !d) return false;
    const reg = seedNid();
    if (Array.isArray(reg) && reg.length > 0){
      const exact = reg.find(r => String(r.nid||"").replace(/[^0-9]/g,"").trim()===n);
      if (exact){
        const rNm = String(exact.fullName||exact.name||"").replace(/\s+/g," ").trim().toLowerCase();
        const rDb = String(exact.dob||"").trim();
        if (rNm && rNm !== nm.toLowerCase()) return false;
        if (rDb && rDb !== d) return false;
      }
    }
    return true;
  }

  window.__SecCore = { K, rJ, wJ, hashStr, devInfo, seedNid, cfg, checkNid };
})();
(function(){
  const { K, rJ, wJ, hashStr, devInfo, seedNid, cfg, checkNid } = window.__SecCore;

  function strongPw(pw){
    const s = String(pw||"");
    return s.length >= 8 && /[A-Za-z\u0980-\u09FF]/.test(s) && /[0-9০-৯]/.test(s);
  }

  function rateOk(key){
    const now = Date.now(), f = rJ(K.FAILS, {});
    const arr = (f[key]||[]).filter(t => now - t < 60000);
    f[key] = arr; wJ(K.FAILS, f);
    return arr.length < 6;
  }
  function addFail(key){
    const f = rJ(K.FAILS, {});
    f[key] = (f[key]||[]).concat(Date.now()).slice(-20);
    wJ(K.FAILS, f);
  }

  function activeSession(){
    const c = cfg(), s = rJ(K.SESSION, null);
    if (!s || !s.adminId || !s.tokenHash || Date.now() > s.expiresAt) return null;
    const adm = rJ(K.ADMINS, []).find(a => a.adminId === s.adminId && a.status === "APPROVED");
    if (!adm) return null;
    const d = devInfo();
    const dev = rJ(K.DEVICES, []).find(x => x.adminId === adm.adminId && x.deviceId === d.deviceId && x.status === "APPROVED" && x.tokenHash === s.tokenHash);
    return dev ? { session: s, admin: adm, device: dev } : null;
  }

  function logAct(actionType, moduleName, oldVal, newVal, actor){
    const cur = actor || activeSession();
    const logs = rJ(K.LOGS, []);
    logs.unshift({
      logId: "LOG-"+Date.now(),
      time: new Date().toISOString(),
      adminId: cur && cur.admin ? cur.admin.adminId : "SYSTEM",
      adminName: cur && cur.admin ? cur.admin.fullName : "System",
      role: cur && cur.admin ? cur.admin.role : "SYSTEM",
      actionType, moduleName, oldVal: oldVal||null, newVal: newVal||null
    });
    wJ(K.LOGS, logs.slice(0, 500));
  }

  function register({ fullName, mobile, password, nid, dob, inviteCode }){
    const c = cfg(), d = devInfo(), admins = rJ(K.ADMINS, []);
    if (!fullName || !mobile || !password) return { ok:false, message:"নাম, মোবাইল ও পাসওয়ার্ড আবশ্যক।" };
    if (!strongPw(password)) return { ok:false, message:"পাসওয়ার্ড অন্তত ৮ অক্ষরের এবং অক্ষর ও সংখ্যাযুক্ত হতে হবে।" };
    if (!checkNid(nid, fullName, dob)) return { ok:false, message:"এনআইডি কার্ড ভুল" };

    const hasOwner = admins.some(a => a.role === "OWNER" && a.status === "APPROVED");
    if (!hasOwner){
      const adminId = "ADM-OWNER-001", tokenHash = hashStr(adminId+d.deviceId+Date.now());
      const owner = { adminId, fullName:fullName.trim(), mobile:mobile.trim(), nid:String(nid).replace(/[^0-9]/g,""), dob, passwordHash:hashStr(password), role:"OWNER", status:"APPROVED" };
      admins.push(owner); wJ(K.ADMINS, admins);
      const devs = rJ(K.DEVICES, []);
      devs.unshift({ requestId:"REQ-"+Date.now(), adminId, adminName:owner.fullName, mobile:owner.mobile, deviceId:d.deviceId, deviceType:d.deviceType, browser:d.browser, requestedAt:new Date().toISOString(), status:"APPROVED", tokenHash });
      wJ(K.DEVICES, devs);
      wJ(K.SESSION, { adminId, tokenHash, expiresAt: Date.now()+c.ttl });
      logAct("CREATE_OWNER", "Security", null, { adminId, fullName:owner.fullName }, { admin:owner });
      return { ok:true, message:"প্রথম Super Admin (Owner) তৈরি হয়েছে।" };
    }

    if (!inviteCode || hashStr(inviteCode.trim()) !== c.inviteHash) return { ok:false, message:"সঠিক Owner Invitation Code প্রয়োজন।" };
    if (admins.some(a => a.mobile === mobile.trim())) return { ok:false, message:"এই মোবাইল নম্বর ইতিমধ্যে নিবন্ধিত।" };

    const adminId = "ADM-"+(admins.length+1)+"-"+Math.random().toString(36).slice(2,5).toUpperCase();
    admins.push({ adminId, fullName:fullName.trim(), mobile:mobile.trim(), nid:String(nid).replace(/[^0-9]/g,""), dob, passwordHash:hashStr(password), role:"SUPER_ADMIN", status:"PENDING_APPROVAL" });
    wJ(K.ADMINS, admins);
    const devs = rJ(K.DEVICES, []);
    devs.unshift({ requestId:"REQ-"+Date.now(), adminId, adminName:fullName.trim(), mobile:mobile.trim(), deviceId:d.deviceId, deviceType:d.deviceType, browser:d.browser, requestedAt:new Date().toISOString(), status:"PENDING_REGISTRATION", tokenHash:null });
    wJ(K.DEVICES, devs);
    logAct("REGISTER_REQ", "Security", null, { adminId, fullName:fullName.trim() });
    return { ok:true, pending:true, message:"অনুরোধ পাঠানো হয়েছে। Owner অনুমোদন করলে লগইন করতে পারবেন।" };
  }

  function login({ mobile, password }){
    const c = cfg(), m = String(mobile||"").trim();
    if (!rateOk(m)) return { ok:false, message:"অতিরিক্ত চেষ্টার কারণে সাময়িক ব্লক।" };
    const admins = rJ(K.ADMINS, []);
    const adm = admins.find(a => a.mobile === m);
    if (!adm || adm.passwordHash !== hashStr(password)){ addFail(m); return { ok:false, message:"মোবাইল বা পাসওয়ার্ড ভুল।" }; }
    if (adm.status !== "APPROVED") return { ok:false, message:"অ্যাকাউন্ট এখনো Owner কর্তৃক অনুমোদিত নয়।" };

    const d = devInfo(), devs = rJ(K.DEVICES, []);
    let rec = devs.find(x => x.adminId === adm.adminId && x.deviceId === d.deviceId);
    if (rec && rec.status === "APPROVED" && rec.tokenHash){
      wJ(K.SESSION, { adminId:adm.adminId, tokenHash:rec.tokenHash, expiresAt:Date.now()+c.ttl });
      logAct("LOGIN", "Auth", null, { adminId:adm.adminId, deviceId:d.deviceId }, { admin:adm });
      return { ok:true, admin:adm };
    }
    if (rec && rec.status === "REJECTED") return { ok:false, message:"এই ডিভাইস বাতিল/প্রত্যাখ্যাত।" };

    if (!rec){
      rec = { requestId:"REQ-"+Date.now()+"-"+Math.random().toString(36).slice(2,4).toUpperCase(), adminId:adm.adminId, adminName:adm.fullName, mobile:adm.mobile, deviceId:d.deviceId, deviceType:d.deviceType, browser:d.browser, requestedAt:new Date().toISOString(), status:"PENDING", tokenHash:null };
      devs.unshift(rec);
    } else {
      rec.status = "PENDING"; rec.deviceType = d.deviceType; rec.browser = d.browser; rec.requestedAt = new Date().toISOString();
    }
    wJ(K.DEVICES, devs);
    return { ok:false, message:"নতুন ডিভাইস অনুমোদনের অনুরোধ Owner-এর কাছে পাঠানো হয়েছে।" };
  }

  function review(reqId, decision){
    const s = activeSession();
    if (!s || s.admin.role !== "OWNER") return { ok:false, message:"শুধুমাত্র Owner অনুমোদন দিতে পারবেন।" };
    const admins = rJ(K.ADMINS, []), devs = rJ(K.DEVICES, []);
    const r = devs.find(x => x.requestId === reqId);
    if (!r) return { ok:false, message:"অনুরোধ পাওয়া যায়নি।" };
    const oldR = Object.assign({}, r);
    const adm = admins.find(a => a.adminId === r.adminId);
    if (decision === "ACCEPT"){
      r.status = "APPROVED"; r.tokenHash = hashStr(r.adminId+r.deviceId+Date.now());
      if (adm) { adm.status = "APPROVED"; wJ(K.ADMINS, admins); }
    } else {
      r.status = "REJECTED"; r.tokenHash = null;
    }
    wJ(K.DEVICES, devs);
    logAct("REVIEW_"+decision, "DeviceApproval", oldR, r);
    return { ok:true };
  }

  function revoke(reqId){
    const s = activeSession();
    if (!s || s.admin.role !== "OWNER") return { ok:false, message:"শুধুমাত্র Owner বাতিল করতে পারবেন।" };
    const devs = rJ(K.DEVICES, []), r = devs.find(x => x.requestId === reqId);
    if (!r) return { ok:false, message:"রেকর্ড পাওয়া যায়নি।" };
    if (r.adminId === s.admin.adminId && r.deviceId === s.device.deviceId) return { ok:false, message:"নিজের বর্তমান Owner ডিভাইস বাতিল করা যাবে না।" };
    const oldR = Object.assign({}, r);
    r.status = "REVOKED"; r.tokenHash = null;
    wJ(K.DEVICES, devs);
    logAct("REVOKE", "DeviceAccess", oldR, r);
    return { ok:true };
  }

  function recoverOwner(recKey, newPass){
    const c = cfg();
    if (!recKey || hashStr(recKey.trim()) !== c.recHash) return { ok:false, message:"Recovery Key ভুল।" };
    if (!strongPw(newPass)) return { ok:false, message:"নতুন পাসওয়ার্ড শক্তিশালী হতে হবে।" };
    const admins = rJ(K.ADMINS, []), owner = admins.find(a => a.role === "OWNER");
    if (!owner) return { ok:false, message:"Owner পাওয়া যায়নি।" };
    owner.passwordHash = hashStr(newPass); owner.status = "APPROVED"; wJ(K.ADMINS, admins);
    const d = devInfo(), tokenHash = hashStr(owner.adminId+d.deviceId+Date.now()), devs = rJ(K.DEVICES, []);
    let rec = devs.find(x => x.adminId === owner.adminId && x.deviceId === d.deviceId);
    if (!rec){ rec = { requestId:"REQ-"+Date.now(), adminId:owner.adminId, adminName:owner.fullName, mobile:owner.mobile, deviceId:d.deviceId, deviceType:d.deviceType, browser:d.browser, requestedAt:new Date().toISOString(), status:"APPROVED", tokenHash }; devs.unshift(rec); }
    else { rec.status = "APPROVED"; rec.tokenHash = tokenHash; }
    wJ(K.DEVICES, devs);
    wJ(K.SESSION, { adminId:owner.adminId, tokenHash, expiresAt:Date.now()+c.ttl });
    logAct("RECOVERY", "Security", null, { adminId:owner.adminId }, { admin:owner });
    return { ok:true, message:"Owner রিকভার সফল।" };
  }

  function addNid(nid, fullName, dob){
    const s = activeSession();
    if (!s || s.admin.role !== "OWNER") return { ok:false, message:"শুধুমাত্র Owner NID যুক্ত করতে পারবেন।" };
    const reg = seedNid(), oldReg = reg.slice();
    const idx = reg.findIndex(x => String(x.nid).replace(/[^0-9]/g,"") === String(nid).replace(/[^0-9]/g,""));
    const item = { nid:String(nid).replace(/[^0-9]/g,"").trim(), fullName:fullName.trim(), dob:dob.trim() };
    if (idx>=0) reg[idx]=item; else reg.push(item);
    wJ(K.NID_DB, reg);
    logAct("ADD_NID", "NidRegistry", oldReg, reg);
    return { ok:true };
  }

  const origSet = localStorage.setItem.bind(localStorage);
  const watch = ["oikko_members","oikko_loans","oikko_repayments","oikko_savings","oikko_investments","oikko_expenses"];
  localStorage.setItem = function(k, v){
    let prev = null;
    if (watch.includes(k)) { try { prev = JSON.parse(localStorage.getItem(k)||"null"); } catch(e){} }
    origSet(k, v);
    if (watch.includes(k)){
      let next = null; try { next = JSON.parse(v); } catch(e){}
      if (JSON.stringify(prev) !== JSON.stringify(next)) logAct("DATA_CHANGE", k, prev, next);
    }
  };

  window.OikkoSecurity = {
    getActiveSession: activeSession, register, login,
    logout: () => { localStorage.removeItem(K.SESSION); },
    reviewRequest: review, revokeDeviceAccess: revoke, recoverOwnerAccount: recoverOwner, addVerifiedNidEntry: addNid,
    getState: () => ({ admins:rJ(K.ADMINS,[]), devices:rJ(K.DEVICES,[]), logs:rJ(K.LOGS,[]), nidRegistry:seedNid() })
  };
})();




// OIKKO_UNIQUE_INVITE_CODES
(function(){
  const INV_KEY = "oikko_sec_unique_invites_v3";
  const ROLES = [
    { key: "PRES", title: "সভাপতি" },
    { key: "SECY", title: "সেক্রেটারি" },
    { key: "CASH", title: "ক্যাশিয়ার" },
    { key: "GSEC", title: "সাধারণ সম্পাদক" },
    { key: "ADMN", title: "নতুন এডমিন" }
  ];
  function gen(prefix){
    return prefix + "-" + Math.random().toString(36).substring(2,6).toUpperCase() + "-" + Math.floor(1000 + Math.random()*9000);
  }
  function loadList(){
    let list = null;
    try { list = JSON.parse(localStorage.getItem(INV_KEY) || "null"); } catch(e){}
    if (!Array.isArray(list)){
      list = ROLES.map(r => ({ code: gen(r.key), roleTitle: r.title, used: false, createdAt: new Date().toISOString() }));
      localStorage.setItem(INV_KEY, JSON.stringify(list));
    }
    return list;
  }
  function saveList(l){ localStorage.setItem(INV_KEY, JSON.stringify(l)); }

  if (window.OikkoSecurity){
    loadList();
    window.OikkoSecurity.getAvailableInvites = function(){
      const raw = loadList().filter(x => !x.used);
      const seen = {};
      return raw.filter(x => {
        if (x.roleTitle !== "নতুন এডমিন" && seen[x.roleTitle]) return false;
        seen[x.roleTitle] = true;
        return true;
      });
    };
    window.OikkoSecurity.createOneTimeInvite = function(roleTitle){
      const sess = window.OikkoSecurity.getActiveSession();
      if (!sess || sess.admin.role !== "OWNER") return { ok:false, message:"শুধুমাত্র Owner কোড তৈরি করতে পারবেন।" };
      const title = String(roleTitle || "নতুন এডমিন").trim() || "নতুন এডমিন";
      const list = loadList();
      const item = { code: gen("ADMN"), roleTitle: title, used: false, createdAt: new Date().toISOString() };
      list.push(item);
      saveList(list);
      return { ok:true, item };
    };
    const origReg = window.OikkoSecurity.register;
    window.OikkoSecurity.register = function(payload){
      const st = window.OikkoSecurity.getState();
      const hasOwner = st.admins.some(a => a.role === "OWNER" && a.status === "APPROVED");
      if (!hasOwner) return origReg.apply(this, arguments);
      const cIn = String((payload && payload.inviteCode) || "").trim().toUpperCase();
      const list = loadList();
      const idx = list.findIndex(x => !x.used && String(x.code || "").toUpperCase() === cIn);
      if (idx === -1) return { ok:false, message:"ইনভিটেশন কোডটি ভুল অথবা ইতিমধ্যে ব্যবহৃত হয়ে গেছে!" };
      const res = origReg.call(this, Object.assign({}, payload, { inviteCode: "RMOSDA@02.10.2026" }));
      if (res && res.ok){
        list[idx].used = true;
        list[idx].usedAt = new Date().toISOString();
        saveList(list);
      }
      return res;
    };
  }
})();

// OIKKO_STRICT_PRE_REGISTERED_NID
(function(){
  if (!window.OikkoSecurity || !window.__SecCore) return;
  const { K, rJ, seedNid } = window.__SecCore;
  const origReg = window.OikkoSecurity.register;

  function isPreApprovedNid(nid, fullName, dob){
    const cleanNid = String(nid || "").replace(/[^0-9]/g, "").trim();
    const cleanName = String(fullName || "").replace(/\s+/g, " ").trim().toLowerCase();
    const cleanDob = String(dob || "").trim();
    if (!cleanNid || !cleanName || !cleanDob) return false;
    const reg = seedNid();
    if (!Array.isArray(reg) || reg.length === 0) return false;
    return reg.some(r => {
      const rNid = String(r.nid || "").replace(/[^0-9]/g, "").trim();
      const rName = String(r.fullName || r.name || "").replace(/\s+/g, " ").trim().toLowerCase();
      const rDob = String(r.dob || "").trim();
      return rNid === cleanNid && rName === cleanName && rDob === cleanDob;
    });
  }

  window.OikkoSecurity.register = function(payload){
    const admins = rJ(K.ADMINS, []);
    const hasOwner = admins.some(a => a.role === "OWNER" && a.status === "APPROVED");
    if (!hasOwner){
      return origReg.apply(this, arguments);
    }
    const p = payload || {};
    if (!isPreApprovedNid(p.nid, p.fullName, p.dob)){
      return {
        ok: false,
        message: "এনআইডি কার্ড ভুল — এই এনআইডি কার্ডটি মেইন অ্যাডমিন প্যানেলে আগে থেকে এন্ট্রি করা নেই!"
      };
    }
    return origReg.apply(this, arguments);
  };
})();

// OIKKO_ADMIN_MGMT_AND_NID_LIST
(function(){
  if (!window.OikkoSecurity || !window.__SecCore) return;
  const { K, rJ, wJ, seedNid } = window.__SecCore;

  window.OikkoSecurity.getAdminsList = function(){
    return rJ(K.ADMINS, []);
  };

  window.OikkoSecurity.toggleSuspendAdmin = function(adminId){
    const sess = window.OikkoSecurity.getActiveSession();
    if (!sess || sess.admin.role !== "OWNER") return { ok:false, message:"শুধুমাত্র Owner এই কাজ করতে পারবেন।" };
    if (adminId === sess.admin.adminId) return { ok:false, message:"নিজের Owner অ্যাকাউন্ট বন্ধ করা যাবে না।" };
    const list = rJ(K.ADMINS, []);
    const adm = list.find(a => a.adminId === adminId);
    if (!adm) return { ok:false, message:"অ্যাডমিন পাওয়া যায়নি।" };
    const oldS = adm.status;
    adm.status = (adm.status === "SUSPENDED") ? "APPROVED" : "SUSPENDED";
    wJ(K.ADMINS, list);
    if (adm.status === "SUSPENDED"){
      const devs = rJ(K.DEVICES, []);
      devs.forEach(d => { if (d.adminId === adminId) d.tokenHash = null; });
      wJ(K.DEVICES, devs);
    }
    window.OikkoSecurity.getState();
    return { ok:true, status: adm.status, prev: oldS };
  };

  window.OikkoSecurity.deleteAdminAccount = function(adminId){
    const sess = window.OikkoSecurity.getActiveSession();
    if (!sess || sess.admin.role !== "OWNER") return { ok:false, message:"শুধুমাত্র Owner অ্যাকাউন্ট ডিলিট করতে পারবেন।" };
    if (adminId === sess.admin.adminId) return { ok:false, message:"নিজের Owner অ্যাকাউন্ট ডিলিট করা যাবে না।" };
    const list = rJ(K.ADMINS, []);
    const next = list.filter(a => a.adminId !== adminId);
    if (next.length === list.length) return { ok:false, message:"অ্যাডমিন পাওয়া যায়নি।" };
    wJ(K.ADMINS, next);
    const devs = rJ(K.DEVICES, []).filter(d => d.adminId !== adminId);
    wJ(K.DEVICES, devs);
    return { ok:true };
  };

  window.OikkoSecurity.getNidList = function(){
    return seedNid();
  };

  window.OikkoSecurity.removeNidEntry = function(nidVal){
    const sess = window.OikkoSecurity.getActiveSession();
    if (!sess || sess.admin.role !== "OWNER") return { ok:false, message:"শুধুমাত্র Owner NID মুছতে পারবেন।" };
    const clean = String(nidVal || "").replace(/[^0-9]/g, "").trim();
    const list = seedNid().filter(r => String(r.nid || "").replace(/[^0-9]/g, "").trim() !== clean);
    wJ(K.NID_DB, list);
    return { ok:true };
  };
})();


/* ROYHATI_STRICT_INVITE_AND_NID_V1 */
(function(){if(!window.OdhikSecurity||!window.__SecCore)return;const {K,rj,seedNid}=window.__SecCore;const origReg=window.OdhikSecurity.register;function normNid(v){return String(v||"").replace(/[^0-9]/g,"").trim();}function hasValidInvite(code){const clean=String(code||"").trim().toUpperCase();if(!clean)return false;try{const raw=localStorage.getItem("odhik_sec_unique_invites_v1");if(raw){const arr=JSON.parse(raw);if(Array.isArray(arr)){const found=arr.find(x=>x&&String(x.code||"").trim().toUpperCase()===clean&&!x.used);if(found)return true;}}}catch(e){}return false;}function isListedNid(nid){const n=normNid(nid);if(!n)return false;const list=Array.isArray(seedNid())?seedNid():[];return list.some(r=>normNid(r&&r.nid)===n);}window.OdhikSecurity.register=function(payload){const admins=rj(K.ADMINS,[]);const hasOwner=admins.some(a=>a.role==="OWNER"&&a.status==="APPROVED");if(!hasOwner)return origReg.apply(this,arguments);const p=payload||{};const inv=(p.inviteCode||p.invCode||"").trim();if(!hasValidInvite(inv)){return {ok:false,message:"বৈধ ও অব্যবহৃত ইনভিটেশন কোড ছাড়া অ্যাডমিন রেজিস্ট্রেশন সম্ভব নয়।"};}if(!isListedNid(p.nid)){return {ok:false,message:"এই NID আগে থেকে অনুমোদিত তালিকায় এন্ট্রি করা নেই।"};}return origReg.apply(this,arguments);};})();

}
