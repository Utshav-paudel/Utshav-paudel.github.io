/* Gym: private, client-side encrypted training log, one page per person.
 *
 * The tracker's code is public (assets/tracker.js). What is private is the log: it is
 * AES-256-GCM encrypted with a key derived from your password (PBKDF2-SHA256, 600k
 * iterations) before it is saved on the device or synced. No password is stored anywhere.
 *
 * Each page sets its person on <html>: data-gym-user, data-gym-name, data-gym-partner,
 * data-gym-partner-name, data-gym-salt and data-gym-log-path.
 *
 * Optional sync goes to ONE private GitHub repository that both people use:
 *   <log path>            your encrypted log
 *   share/<user>.json     a small plain summary: which days you trained, and which session.
 *                          No weights, sets or body data. Your partner's page reads it.
 * The repository must be private: the summary is not encrypted, so your partner can read it. */
"use strict";
(() => {
  const ITER = 600000;
  const PUSH_DELAY_MS = 90 * 1000;          // one commit per pause in logging, not one per set
  const PARTNER_EVERY_MS = 5 * 60 * 1000;   // refresh the partner's summary while the page is open
  const D = document.documentElement.dataset;
  const ME = { user: D.gymUser || "me", name: D.gymName || "Me" };
  const PARTNER = D.gymPartner ? { user: D.gymPartner, name: D.gymPartnerName || D.gymPartner } : null;
  const SALT = D.gymSalt;
  // The first page used plain "gym." keys; keep them so existing devices keep their settings.
  const P = ME.user === "utshav" ? "gym." : `gym.${ME.user}.`;
  const LS = { log: P + "log", old: P + "log.old", tok: P + "tok", cfg: P + "cfg", fails: P + "fails", keep: P + "keep", partner: P + "partner", link: P + "link" };
  const IDB = ME.user === "utshav" ? "gym" : `gym-${ME.user}`;
  const [DEF_OWNER = "", DEF_REPO = ""] = (D.gymRepo || "").split("/");   // filled in for you; can be changed in settings
  const DEFAULT_CFG = { owner: DEF_OWNER, repo: DEF_REPO, branch: "main", path: D.gymLogPath || "gym-log.enc.json" };
  const SHARE_PATH = `share/${ME.user}.json`;
  const PARTNER_PATH = PARTNER ? `share/${PARTNER.user}.json` : null;

  const $ = (s) => document.querySelector(s);
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
    del(k) { try { localStorage.removeItem(k); } catch {} },
    json(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  };
  // Stable JSON, so two logs with the same content always compare equal.
  const canon = (o) => JSON.stringify(o, (k, v) => (v && typeof v === "object" && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map((x) => [x, v[x]])) : v));
  const pick = (o) => ({ days: (o && o.days) || {}, body: (o && o.body) || {}, plan: (o && o.plan) || null });

  // ---------- crypto ----------
  async function deriveKey(password, salt, iter = ITER) {
    const base = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, base,
      { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function seal(obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, S.key, enc.encode(JSON.stringify(obj))));
    return { v: 2, kdf: "PBKDF2-SHA256", iter: ITER, salt: SALT, iv: b64(iv), ct: b64(ct), savedAt: obj.savedAt || null };
  }
  async function open(key, env) {
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(env.iv) }, key, unb64(env.ct));
    return JSON.parse(dec.decode(pt));
  }
  // Opens a sealed log with the current key, or with a typed password if it was sealed under another salt.
  async function openEnv(env, password = S && S.pw) {
    try { if (env.salt === SALT && (env.iter || ITER) === ITER) return await open(S.key, env); } catch {}
    try {
      if (password) return await open(await deriveKey(password, unb64(env.salt), env.iter || ITER), env);
    } catch {}
    return null;
  }

  // ---------- "stay unlocked": the derived key (never the password) kept in IndexedDB, non-extractable ----------
  function idb(mode, fn) {
    return new Promise((res) => {
      try {
        const r = indexedDB.open(IDB, 1);
        r.onupgradeneeded = () => r.result.createObjectStore("k");
        r.onerror = () => res(null);
        r.onsuccess = () => {
          try {
            const tx = r.result.transaction("k", mode), q = fn(tx.objectStore("k"));
            tx.oncomplete = () => { r.result.close(); res(q.result ?? null); };
            tx.onerror = tx.onabort = () => res(null);
          } catch { res(null); }
        };
      } catch { res(null); }
    });
  }
  const rememberKey = (rec) => idb("readwrite", (s) => s.put(rec, "key"));
  const recallKey = () => idb("readonly", (s) => s.get("key"));
  const forgetKey = () => idb("readwrite", (s) => s.delete("key"));

  // ---------- state ----------
  let S = null;                                  // { key, pw (null when resumed from a remembered key) }
  let data = pick(null);                          // { days, body, plan }
  let partner = ls.json(LS.partner, null);        // the partner's last summary seen on this device
  let status = { text: "Saved on this device", warn: false };
  let saveTimer = null, pushTimer = null, partnerTimer = null, remoteSha = null, dirty = false;
  const cfg = () => { const c = ls.json(LS.cfg, {}); return Object.assign({}, DEFAULT_CFG, c.owner && c.repo ? c : {}); };
  const syncOn = () => !!ls.get(LS.tok) && !!cfg().owner && !!cfg().repo;

  function setStatus(text, warn = false) {
    status = { text, warn };
    const el = $("#g-status"); el.textContent = text; el.classList.toggle("g-warn", warn);
    if (window.GYM.onStatus) window.GYM.onStatus(text, warn);
  }

  // The tracker talks to the lock only through this object.
  window.GYM = {
    me: ME,
    partner: PARTNER,
    plan: null,                            // the sealed personal plan, if this page has one
    load: () => data,
    save(obj) { data = pick(obj); dirty = true; clearTimeout(saveTimer); saveTimer = setTimeout(persist, 300); },
    status: () => status,
    partnerData: () => partner,            // { name, updatedAt, days: { "YYYY-MM-DD": { s, st } } } or null
    syncOn,
    refreshPartner: () => pullPartner(),
    openSettings: () => $("#g-open-settings").click(),
    onStatus: null, onData: null, onPartner: null,
  };

  const snapshot = () => ({ ...data, savedAt: new Date().toISOString() });
  async function persist() {
    clearTimeout(saveTimer); saveTimer = null;
    if (!S) return;
    ls.set(LS.log, JSON.stringify(await seal(snapshot())));
    dirty = false;
    if (syncOn()) { setStatus("Saved. Syncing soon…"); clearTimeout(pushTimer); pushTimer = setTimeout(pushNow, PUSH_DELAY_MS); }
    else setStatus("Saved on this device");
  }
  // Newest entry per day wins, so two devices never overwrite each other's days. Newest plan wins.
  function mergeLog(a, b) {
    const out = { days: { ...(a.days || {}) }, body: { ...(a.body || {}) }, plan: a.plan || null };
    for (const col of ["days", "body"]) {
      for (const [id, v] of Object.entries(b[col] || {})) {
        const cur = out[col][id];
        if (!cur || (v.ts || 0) > (cur.ts || 0)) out[col][id] = v;
      }
    }
    if (b.plan && (!out.plan || (b.plan.ts || 0) > (out.plan.ts || 0))) out.plan = b.plan;
    return out;
  }
  function adopt(merged) { data = pick(merged); if (window.GYM.onData) window.GYM.onData(data); }

  // What the partner may see: trained or not, and the session's name. Nothing else.
  function summary() {
    const days = {}, since = new Date(Date.now() - 120 * 864e5).toISOString().slice(0, 10);
    for (const [d, v] of Object.entries(data.days || {})) {
      if (d < since || !v) continue;
      const sets = v.sets ? Object.values(v.sets).flat().filter((x) => Number(x && typeof x === "object" ? x.r : x) > 0).length : 0;
      const runs = v.run && Number(v.run.min) > 0;
      const st = v.status === "done" || v.status === "floor" || v.done || v.floor ? "done"
        : v.status === "rest" || v.rest ? "rest" : sets > 0 || runs ? "started" : null;
      if (st) days[d] = { s: v.name || "", st };
    }
    return { v: 1, user: ME.user, name: ME.name, updatedAt: new Date().toISOString(), days };
  }

  // ---------- GitHub sync (optional) ----------
  async function getToken() {
    const raw = ls.json(LS.tok, null);
    if (!raw || !S) return null;
    try { return dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(raw.iv) }, S.key, unb64(raw.ct))); }
    catch { return null; }
  }
  async function saveToken(tok) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, S.key, enc.encode(tok)));
    ls.set(LS.tok, JSON.stringify({ iv: b64(iv), ct: b64(ct) }));
  }
  async function gh(tok, method, path, body) {
    const c = cfg();
    const url = `https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/${path.split("/").map(encodeURIComponent).join("/")}`
      + (method === "GET" ? `?ref=${encodeURIComponent(c.branch)}&t=${Date.now()}` : "");
    const r = await fetch(url, {
      method, cache: "no-store",
      headers: { Authorization: `Bearer ${tok}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) { const e = new Error(`GitHub ${r.status}`); e.status = r.status; throw e; }
    return r.json();
  }
  // Returns { sha, json } for a file, or null when it does not exist yet.
  async function getFile(tok, path) {
    try {
      const j = await gh(tok, "GET", path);
      return { sha: j.sha, json: JSON.parse(dec.decode(unb64(j.content.replace(/\n/g, "")))) };
    } catch (e) { if (e.status === 404) return null; throw e; }
  }
  const putFile = async (tok, path, obj, sha, message) => {
    const body = { message, content: b64(enc.encode(JSON.stringify(obj))), sha: sha || undefined };
    try { return await gh(tok, "PUT", path, { ...body, branch: cfg().branch }); }
    catch (e) { if (e.status !== 404 || sha) throw e; return gh(tok, "PUT", path, body); }   // a brand-new repo has no branch yet: the first file creates it
  };
  async function pullRemote(tok) {
    const f = await getFile(tok, cfg().path);
    remoteSha = f ? f.sha : null;
    return f ? f.json : null;
  }
  const syncError = (e) => setStatus(e.status === 401 || e.status === 403 ? "GitHub rejected the token. Check Sync and settings."
    : e.status === 404 ? "GitHub could not find that repository or branch. Check Sync and settings."
    : "Offline: saved on this device. It will sync next time.", true);

  async function pushShare(tok) {
    const f = await getFile(tok, SHARE_PATH);
    try { await putFile(tok, SHARE_PATH, summary(), f && f.sha, `Gym: ${ME.name} summary`); }
    catch (e) {
      if (e.status !== 409 && e.status !== 422) throw e;
      const g = await getFile(tok, SHARE_PATH);
      await putFile(tok, SHARE_PATH, summary(), g && g.sha, `Gym: ${ME.name} summary`);
    }
  }
  async function pushNow() {
    clearTimeout(pushTimer); pushTimer = null;
    if (!S || !syncOn()) return;
    const tok = await getToken();
    if (!tok) return;
    setStatus("Syncing…");
    const put = async () => {
      const r = await putFile(tok, cfg().path, await seal(snapshot()), remoteSha,
        `Gym log (${ME.name}) ${new Date().toISOString().slice(0, 16).replace("T", " ")}`);
      remoteSha = r.content.sha;
    };
    try {
      try { await put(); }
      catch (e) {
        if (e.status !== 409 && e.status !== 422) throw e;
        const remote = await pullRemote(tok);            // another device saved first: merge, then retry once
        if (remote) { const other = await openEnv(remote); if (other) { adopt(mergeLog(data, other)); ls.set(LS.log, JSON.stringify(await seal(snapshot()))); } }
        await put();
      }
      await pushShare(tok);
      setStatus("Synced to GitHub");
    } catch (e) { syncError(e); }
  }
  // On unlock: take anything newer from GitHub, then send back anything GitHub is missing.
  async function pullAndMerge() {
    if (!S || !syncOn()) return;
    const tok = await getToken();
    if (!tok) return;
    setStatus("Checking GitHub…");
    try {
      const remote = await pullRemote(tok);
      let other = null;
      if (remote) {
        other = await openEnv(remote);
        if (!other) { setStatus("The log on GitHub uses a different password, so it was left alone. Check you typed your password correctly.", true); return; }
        const before = canon(data), merged = mergeLog(data, other);
        if (canon(merged) !== before) { adopt(merged); ls.set(LS.log, JSON.stringify(await seal(snapshot()))); }
      }
      if (!other || canon(data) !== canon(pick(other))) await pushNow();
      else { await pushShare(tok); setStatus("Synced to GitHub"); }
    } catch (e) { syncError(e); }
    pullPartner();
  }
  async function pullPartner() {
    if (!PARTNER || !S || !syncOn()) return;
    const tok = await getToken();
    if (!tok) return;
    try {
      const f = await getFile(tok, PARTNER_PATH);
      partner = f && f.json && f.json.days ? { name: f.json.name || PARTNER.name, updatedAt: f.json.updatedAt || null, days: f.json.days } : null;
      if (partner) ls.set(LS.partner, JSON.stringify(partner));
    } catch { /* offline: keep the last summary seen */ }
    if (window.GYM.onPartner) window.GYM.onPartner(partner);
  }

  // ---------- the page's own plan, when it is personal (sealed with the same key as the log) ----------
  async function openPlan(key) {
    if (!D.gymPlan) return null;
    const r = await fetch(D.gymPlan, { cache: "no-store" });
    if (!r.ok) throw new Error("Could not load your plan. Are you online?");
    return open(key, await r.json());          // throws on the wrong key
  }

  // ---------- connecting another device ----------
  // The link carries this device's sync token, still encrypted with the page's password, after the "#",
  // which browsers never send to a server. Opened elsewhere, it does nothing until that password is typed.
  const b64u = (s) => s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), unb64u = (s) => s.replace(/-/g, "+").replace(/_/g, "/");
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  function setupHash() {
    const t = ls.json(LS.tok, null), c = cfg(); if (!t || !syncOn()) return "";
    return `#setup=${b64u(t.iv)}.${b64u(t.ct)}.${b64u(btoa(`${c.owner}/${c.repo}@${c.branch}`))}`;
  }
  // The same encrypted setup can be published next to the page (sync.json), so that signing in with the
  // password is all any device needs. A link with a newer setup still wins over it once.
  let published = "", publishedReady = null;
  const loadPublished = () => publishedReady || (publishedReady = fetch("sync.json", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((j) => { published = (j && typeof j.setup === "string" && j.setup) || ""; }).catch(() => { publishedReady = null; }));
  const inAddress = () => (location.hash.startsWith("#setup=") ? location.hash.slice(7) : "");
  const applied = () => { const a = ls.json(LS.link, []); return Array.isArray(a) ? a : []; };
  const isNew = (id) => !!id && !(ls.get(LS.tok) && applied().includes(id));
  function readSetup() {
    const id = isNew(inAddress()) ? inAddress() : isNew(published) ? published : inAddress() || published;
    const m = id.match(/^([\w-]+)\.([\w-]+)\.([\w-]+)$/); if (!m) return null;
    try { const [, o, rp, b] = atob(unb64u(m[3])).match(/^([\w.-]+)\/([\w.-]+)@(.+)$/); return { id, tok: { iv: unb64u(m[1]), ct: unb64u(m[2]) }, cfg: { owner: o, repo: rp, branch: b } }; } catch { return null; }
  }
  const pad4 = (x) => x + "=".repeat((4 - (x.length % 4)) % 4);
  async function setupOpens(key, su) {
    try { await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(pad4(su.tok.iv)) }, key, unb64(pad4(su.tok.ct))); return true; } catch { return false; }
  }
  function applySetup(su) {   // once per setup, so an old one never replaces a newer token
    if (!isNew(su.id)) return;
    ls.set(LS.tok, JSON.stringify({ iv: pad4(su.tok.iv), ct: pad4(su.tok.ct) })); ls.set(LS.cfg, JSON.stringify({ ...DEFAULT_CFG, ...su.cfg }));
    ls.set(LS.link, JSON.stringify([...new Set([su.id, published, inAddress()])].filter(Boolean)));
  }
  // iPhone gives a home-screen app its own empty storage. Keeping the encrypted setup in the address (and
  // leaving out the manifest, which would replace that address) lets the app connect with just the password.
  if (IOS) { const m = document.querySelector("link[rel=manifest]"); if (m) m.remove(); }
  const keepSetupInAddress = () => {
    if (published) { if (inAddress()) history.replaceState(history.state, "", location.pathname); return; }   // not needed: the page itself has it
    if (IOS && syncOn()) { const h = setupHash(); if (h && h !== location.hash) history.replaceState(history.state, "", location.pathname + h); if (h) ls.set(LS.link, JSON.stringify([...new Set([...applied(), h.slice(7)])])); }
  };
  window.addEventListener("hashchange", () => { if (isNew(inAddress())) location.reload(); });

  // ---------- unlock ----------
  const isNewDevice = () => { const env = ls.json(LS.log, null); return !env || env.salt !== SALT; };
  function showSetup() {
    const su = readSetup(), linked = su && (isNewDevice() || isNew(su.id));
    const fresh = isNewDevice() && !D.gymPlan && !su;
    if (linked && isNewDevice()) $("#g-keep").checked = true;
    $("#g-pw2-wrap").hidden = !fresh;
    $("#g-pw2").required = fresh;
    $("#g-unlock").textContent = linked ? "Connect this device" : fresh || isNewDevice() ? "Set up this device" : "Unlock";
    $("#g-lead").textContent = linked ? "Type your password once and this device is connected." : fresh
      ? "First time on this device. Choose your password, or type the one you use on your other devices."
      : "Private. Your log is encrypted until you unlock it.";
  }
  async function unlock(pw, pw2, keep) {
    const fails = ls.json(LS.fails, { n: 0, until: 0 });
    if (Date.now() < fails.until) throw new Error(`Too many attempts. Try again in ${Math.ceil((fails.until - Date.now()) / 1000)} s.`);
    if (!SALT) throw new Error("This page is missing its settings.");
    const env = ls.json(LS.log, null);
    if (env && env.salt !== SALT) { ls.set(LS.old, JSON.stringify(env)); ls.del(LS.log); }   // from the old tracker: keep it for recovery
    const [key] = await Promise.all([deriveKey(pw, unb64(SALT)), loadPublished()]);
    let mine = ls.json(LS.log, null);
    const su = readSetup(), suOk = !!su && await setupOpens(key, su), wrong = () => {
      fails.n += 1; if (fails.n >= 3) fails.until = Date.now() + Math.min(300000, 2 ** (fails.n - 3) * 15000);
      ls.set(LS.fails, JSON.stringify(fails));
      return new Error("Wrong password.");
    };
    let plan = null;
    if (D.gymPlan) {
      try { plan = await openPlan(key); }
      catch (e) {
        if (/online/.test(e.message)) throw e;
        throw wrong();
      }
    }
    if (mine) {
      try { data = pick(await open(key, mine)); }
      catch {
        if (!suOk) throw wrong();
        ls.set(LS.old, JSON.stringify(mine)); mine = null; data = pick(null);   // this device was started with another password: keep that log aside
      }
    } else if (su) {
      if (!suOk) throw wrong();
      data = pick(null);
    } else {
      if (pw.length < 8) throw new Error("Use at least 8 characters.");
      if (!plan && pw !== pw2) throw new Error("The two passwords don't match.");
      data = pick(null);
    }
    ls.del(LS.fails);
    if (suOk) applySetup(su);
    S = { key, pw };
    if (!mine) ls.set(LS.log, JSON.stringify(await seal(snapshot())));   // so this device can check the password next time
    if (keep) { await rememberKey({ key, salt: SALT, iter: ITER }); ls.set(LS.keep, "1"); }
    else { await forgetKey(); ls.del(LS.keep); }
    window.GYM.plan = plan;
    await start();
    if (su && !suOk && !syncOn()) setStatus("Sync is off here: this device uses a different password from your other ones.", true);
  }
  // Reopens without the password when "stay unlocked" was ticked on this device.
  async function resume() {
    if (!ls.get(LS.keep)) return false;
    try {
      const rec = await recallKey();
      if (!rec || !rec.key || rec.salt !== SALT) return false;
      const env = ls.json(LS.log, null);
      if (!env || env.salt !== SALT) return false;
      data = pick(await open(rec.key, env));
      window.GYM.plan = await openPlan(rec.key);
      S = { key: rec.key, pw: null };
      await loadPublished();
      const su = readSetup(); if (su && await setupOpens(rec.key, su)) applySetup(su);
      await start();
      return true;
    } catch { return false; }
  }
  async function start() {
    const stranded = !!ls.get(LS.old);
    status = stranded ? { text: "This device also holds an older log with another password. Open settings to bring it across.", warn: true }
      : { text: syncOn() ? "Saved on this device" : "Saved on this device. Sync is off.", warn: false };
    $("#g-lock-screen").hidden = true; $("#g-pw").value = ""; $("#g-pw2").value = "";
    $("#g-bar").hidden = false; $("#g-app").hidden = false;
    if (!window.GymTracker) { setStatus("The tracker could not start. Reload the page.", true); return; }
    window.GymTracker.mount($("#g-app"), window.GYM);
    setStatus(status.text, status.warn);
    $("#g-recover").hidden = !stranded;
    keepSetupInAddress();
    pullAndMerge();
    clearInterval(partnerTimer);
    partnerTimer = setInterval(() => { if (document.visibilityState === "visible") pullPartner(); }, PARTNER_EVERY_MS);
  }

  // ---------- lock screen ----------
  $("#g-keep").checked = !!ls.get(LS.keep);
  showSetup(); loadPublished().then(() => { if (!S) showSetup(); });
  $("#g-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("#g-unlock"), msg = $("#g-msg"), label = btn.textContent;
    btn.disabled = true; btn.textContent = "Unlocking…"; msg.textContent = "";
    try { await unlock($("#g-pw").value, $("#g-pw2").value, $("#g-keep").checked); }
    catch (err) { msg.textContent = err.message || "Could not unlock."; $("#g-pw").select(); }
    finally { btn.disabled = false; btn.textContent = label; }
  });
  (async () => {
    if (!ls.get(LS.keep)) { $("#g-pw").focus(); return; }
    const form = $("#g-form"); form.hidden = true;
    if (!(await resume())) { form.hidden = false; showSetup(); $("#g-pw").focus(); }
  })();

  // ---------- settings ----------
  const dlg = $("#g-dlg");
  const note = (t, warn = false) => setStatus(t, warn);
  $("#g-open-settings").addEventListener("click", () => {
    const c = cfg();
    $("#g-repo").value = c.owner && c.repo ? `${c.owner}/${c.repo}` : "";
    $("#g-branch").value = c.branch;
    $("#g-tok").value = ""; $("#g-tok").placeholder = ls.get(LS.tok) ? "Saved (enter a new one to replace)" : "github_pat_…";
    showConnect(); dlg.showModal();
  });
  // ----- "Connect a phone": a QR code and a link -----
  const link = () => location.origin + location.pathname + setupHash();
  function showConnect() { const on = syncOn() && !!setupHash() && setupHash().slice(7) !== published; $("#g-connect").hidden = !on; $("#g-connect-box").hidden = true; $("#g-connect-btn").hidden = false; }
  $("#g-connect-btn").addEventListener("click", () => {
    const q = window.qrcode(0, "L"); q.addData(link()); q.make(); const n = q.getModuleCount(); let d = "";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
    $("#g-qr").innerHTML = `<svg viewBox="-4 -4 ${n + 8} ${n + 8}" role="img" aria-label="QR code to connect a phone" shape-rendering="crispEdges"><path fill="#fff" d="M-4-4h${n + 8}v${n + 8}h-${n + 8}z"/><path fill="#000" d="${d}"/></svg>`;
    $("#g-connect-btn").hidden = true; $("#g-connect-box").hidden = false; $("#g-share").hidden = !navigator.share; $("#g-copied").textContent = "";
  });
  $("#g-copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(link()); $("#g-copied").textContent = "Link copied. Send it, then tell them the password separately."; }
    catch { $("#g-copied").textContent = "Couldn't copy here. Use the QR code instead."; }
  });
  $("#g-share").addEventListener("click", () => navigator.share({ title: document.title, text: "Open this and type your gym password once:", url: link() }).catch(() => {}));
  $("#g-close").addEventListener("click", () => dlg.close());
  $("#g-lock-btn").addEventListener("click", async () => {
    if (dirty) await persist();
    await forgetKey(); ls.del(LS.keep);
    location.reload();   // drops the key and everything decrypted from memory
  });
  $("#g-save-sync").addEventListener("click", async () => {
    const [owner, repo] = $("#g-repo").value.trim().replace(/^https:\/\/github\.com\//, "").replace(/\/+$/, "").split("/");
    if (!owner || !repo) return note("Enter the repository as owner/name.", true);
    ls.set(LS.cfg, JSON.stringify({ ...cfg(), owner, repo, branch: $("#g-branch").value.trim() || "main" }));
    const tok = $("#g-tok").value.trim();
    if (tok) await saveToken(tok);
    if (!ls.get(LS.tok)) return note("Add a token to turn sync on.", true);
    remoteSha = null; $("#g-tok").value = "";
    keepSetupInAddress(); showConnect();
    await pullAndMerge();
  });
  $("#g-clear-tok").addEventListener("click", () => { ls.del(LS.tok); clearTimeout(pushTimer); if (readSetup()) history.replaceState(history.state, "", location.pathname); showConnect(); note("Token removed. Saved on this device."); });
  $("#g-export").addEventListener("click", async () => {
    const blob = new Blob([JSON.stringify(await seal(snapshot()))], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `gym-${ME.user}-${new Date().toISOString().slice(0, 10)}.enc.json`;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $("#g-import-btn").addEventListener("click", () => $("#g-import").click());
  $("#g-import").addEventListener("change", async (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    let other = null;
    try { other = await openEnv(JSON.parse(await f.text())); } catch {}
    if (!other) return note("That backup could not be opened with this password.", true);
    adopt(mergeLog(data, other)); await persist();
    note("Backup restored and merged.");
  });
  $("#g-recover-btn").addEventListener("click", async () => {
    const env = ls.json(LS.old, null), pw = $("#g-old-pw").value;
    const other = env && pw ? await openEnv(env, pw) : null;
    if (!other) return note("That password does not open the older log.", true);
    adopt(mergeLog(data, other)); await persist();
    ls.del(LS.old); $("#g-old-pw").value = ""; $("#g-recover").hidden = true;
    note("Older log brought across.");
    pullAndMerge();
  });
  $("#g-forget").addEventListener("click", async () => {
    if (!confirm("Remove the saved log, token and unlock from this browser?")) return;
    Object.values(LS).forEach(ls.del); await forgetKey(); history.replaceState(null, "", location.pathname); location.reload();
  });

  // Save and sync before the tab goes away, so a closed phone never loses the last set.
  document.addEventListener("visibilitychange", async () => {
    if (!S) return;
    if (document.visibilityState === "visible") { pullPartner(); return; }
    if (dirty) await persist();
    if (pushTimer) pushNow();
  });
})();
