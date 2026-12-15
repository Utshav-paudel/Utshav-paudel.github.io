/* Gym: private, client-side encrypted training log.
 * Everything behind the lock (the tracker itself and the log it keeps) is AES-256-GCM
 * encrypted with a key derived from your password via PBKDF2-SHA256 (600k iterations).
 * This file is only the lock. It holds no plan, no log and no password.
 * The vault (vault.enc.json) is rebuilt with scripts/seal-gym.mjs. */
"use strict";
(() => {
  const ITER = 600000;
  const PUSH_DELAY_MS = 90 * 1000; // one commit per pause in logging, not one per set
  const LS = { log: "gym.log", old: "gym.log.old", tok: "gym.tok", cfg: "gym.cfg", fails: "gym.fails", keep: "gym.keep" };
  const DEFAULT_CFG = { owner: "", repo: "", branch: "main", path: "gym-log.enc.json" };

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

  // ---------- crypto ----------
  async function deriveKey(password, salt, iter = ITER) {
    const base = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, base,
      { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function seal(obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, S.key, enc.encode(JSON.stringify(obj))));
    return { v: 1, kdf: "PBKDF2-SHA256", iter: S.iter, salt: S.salt, iv: b64(iv), ct: b64(ct), savedAt: obj.savedAt || null };
  }
  async function open(key, env) {
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(env.iv) }, key, unb64(env.ct));
    return JSON.parse(dec.decode(pt));
  }
  // Opens a sealed log with the current key, or with the typed password if it was sealed under another salt.
  async function openEnv(env, password = S.pw) {
    try {
      if (env.salt === S.salt && (env.iter || ITER) === S.iter) return await open(S.key, env);
      if (password) return await open(await deriveKey(password, unb64(env.salt), env.iter || ITER), env);
    } catch {}
    return null;
  }

  // ---------- "stay unlocked": the derived key (never the password) kept in IndexedDB, non-extractable ----------
  function idb(mode, fn) {
    return new Promise((res) => {
      try {
        const r = indexedDB.open("gym", 1);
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
  let S = null;                          // { key, salt (base64), iter, pw (null when resumed from a remembered key) }
  let data = { days: {}, body: {} };     // the log: one entry per day, one per body measurement
  let status = { text: "Saved on this device", warn: false };
  let saveTimer = null, pushTimer = null, remoteSha = null, dirty = false;
  const cfg = () => Object.assign({}, DEFAULT_CFG, ls.json(LS.cfg, {}));
  const syncOn = () => !!ls.get(LS.tok) && !!cfg().owner && !!cfg().repo;

  function setStatus(text, warn = false) {
    status = { text, warn };
    const el = $("#g-status"); el.textContent = text; el.classList.toggle("g-warn", warn);
    if (window.GYM.onStatus) window.GYM.onStatus(text, warn);
  }

  // The tracker talks to the lock only through this object.
  window.GYM = {
    load: () => data,
    save(obj) { data = { days: obj.days, body: obj.body }; dirty = true; clearTimeout(saveTimer); saveTimer = setTimeout(persist, 300); },
    status: () => status.text,
    onStatus: null,   // set by the tracker: (text, warn) => void
    onData: null,     // set by the tracker: called when entries arrive from another device
  };

  const snapshot = () => ({ days: data.days, body: data.body, savedAt: new Date().toISOString() });
  async function persist() {
    clearTimeout(saveTimer); saveTimer = null;
    if (!S) return;
    ls.set(LS.log, JSON.stringify(await seal(snapshot())));
    dirty = false;
    if (syncOn()) { setStatus("Saved. Syncing soon…"); clearTimeout(pushTimer); pushTimer = setTimeout(pushNow, PUSH_DELAY_MS); }
    else setStatus("Saved on this device");
  }
  // Newest entry per day wins, so two devices never overwrite each other's days.
  function mergeLog(a, b) {
    const out = { days: { ...(a.days || {}) }, body: { ...(a.body || {}) } };
    for (const col of ["days", "body"]) {
      for (const [id, v] of Object.entries(b[col] || {})) {
        const cur = out[col][id];
        if (!cur || (v.ts || 0) > (cur.ts || 0)) out[col][id] = v;
      }
    }
    return out;
  }
  function adopt(merged) { data = merged; if (window.GYM.onData) window.GYM.onData(data); }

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
  async function gh(tok, method, body) {
    const c = cfg();
    const url = `https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/${c.path.split("/").map(encodeURIComponent).join("/")}`
      + (method === "GET" ? `?ref=${encodeURIComponent(c.branch)}&t=${Date.now()}` : "");
    const r = await fetch(url, {
      method, cache: "no-store",
      headers: { Authorization: `Bearer ${tok}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) { const e = new Error(`GitHub ${r.status}`); e.status = r.status; throw e; }
    return r.json();
  }
  // Returns the sealed log on GitHub, or null when the file does not exist yet.
  async function pullRemote(tok) {
    try {
      const j = await gh(tok, "GET");
      remoteSha = j.sha;
      return JSON.parse(dec.decode(unb64(j.content.replace(/\n/g, ""))));
    } catch (e) {
      if (e.status === 404) { remoteSha = null; return null; }
      throw e;
    }
  }
  const syncError = (e) => setStatus(e.status === 401 || e.status === 403 ? "GitHub rejected the token. Check Sync and settings."
    : e.status === 404 ? "GitHub could not find that repository or branch. Check Sync and settings."
    : "Offline: saved on this device. It will sync next time.", true);

  async function pushNow() {
    clearTimeout(pushTimer); pushTimer = null;
    if (!S || !syncOn()) return;
    const tok = await getToken();
    if (!tok) return;
    setStatus("Syncing…");
    const put = async () => {
      const env = await seal(snapshot());
      const r = await gh(tok, "PUT", { message: `Gym log ${new Date().toISOString().slice(0, 16).replace("T", " ")}`,
        content: b64(enc.encode(JSON.stringify(env))), branch: cfg().branch, sha: remoteSha || undefined });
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
        if (!other) { setStatus("The copy on GitHub is sealed with a different password, so it was left alone.", true); return; }
        const before = canon({ days: data.days, body: data.body }), merged = mergeLog(data, other);
        if (canon(merged) !== before) { adopt(merged); ls.set(LS.log, JSON.stringify(await seal(snapshot()))); }
      }
      if (!other || canon({ days: data.days, body: data.body }) !== canon({ days: other.days || {}, body: other.body || {} })) await pushNow();
      else setStatus("Synced to GitHub");
    } catch (e) { syncError(e); }
  }

  // ---------- unlock ----------
  async function fetchVault() {
    const r = await fetch("vault.enc.json", { cache: "no-store" });
    if (!r.ok) throw new Error("vault");
    return r.json();
  }
  async function unlock(pw, keep) {
    const fails = ls.json(LS.fails, { n: 0, until: 0 });
    if (Date.now() < fails.until) throw new Error(`Too many attempts. Try again in ${Math.ceil((fails.until - Date.now()) / 1000)} s.`);
    let vault;
    try { vault = await fetchVault(); } catch { throw new Error("Could not load the vault. Are you online?"); }
    const iter = vault.iter || ITER, key = await deriveKey(pw, unb64(vault.salt), iter);
    let bundle;
    try { bundle = await open(key, vault); }
    catch {
      fails.n += 1; if (fails.n >= 3) fails.until = Date.now() + Math.min(300000, 2 ** (fails.n - 3) * 15000);
      ls.set(LS.fails, JSON.stringify(fails));
      throw new Error("Wrong password.");
    }
    ls.del(LS.fails);
    S = { key, salt: vault.salt, iter, pw };
    if (keep) { await rememberKey({ key, salt: vault.salt, iter }); ls.set(LS.keep, "1"); }
    else { await forgetKey(); ls.del(LS.keep); }
    await start(bundle);
  }
  // Reopens without the password when "stay unlocked" was ticked and the vault has not been re-sealed since.
  async function resume() {
    if (!ls.get(LS.keep)) return false;
    try {
      const rec = await recallKey();
      if (!rec || !rec.key) return false;
      const vault = await fetchVault();
      if (vault.salt !== rec.salt || (vault.iter || ITER) !== rec.iter) return false;
      const bundle = await open(rec.key, vault);
      S = { key: rec.key, salt: rec.salt, iter: rec.iter, pw: null };
      await start(bundle);
      return true;
    } catch { return false; }
  }
  async function start(bundle) {
    // 1) The log saved on this device.
    const env = ls.json(LS.log, null);
    if (env) {
      const got = await openEnv(env);
      if (got) data = { days: got.days || {}, body: got.body || {} };
      else { ls.set(LS.old, JSON.stringify(env)); ls.del(LS.log); }   // sealed under a previous password: keep it for recovery
    }
    const stranded = !!ls.get(LS.old);
    status = stranded ? { text: "A log on this device is sealed with a previous password. Open Sync and settings to recover it.", warn: true }
      : { text: "Saved on this device", warn: false };

    // 2) Mount the tracker: styles, markup, then its script (as a blob, so the page needs no inline script).
    document.title = bundle.title || "Gym";
    const style = document.createElement("style"); style.textContent = bundle.css; document.head.append(style);
    $("#g-lock-screen").hidden = true; $("#g-pw").value = "";
    $("#g-app").innerHTML = bundle.html; $("#g-bar").hidden = false; $("#g-app").hidden = false;
    const url = URL.createObjectURL(new Blob([bundle.js], { type: "text/javascript" }));
    try {
      await new Promise((res, rej) => {
        const sc = document.createElement("script"); sc.src = url; sc.onload = res;
        sc.onerror = () => rej(new Error("The tracker could not start.")); document.body.append(sc);
      });
    } finally { URL.revokeObjectURL(url); }
    setStatus(status.text, status.warn);
    $("#g-recover").hidden = !stranded;

    // 3) Newer entries from another device, if sync is set up.
    if (!stranded) pullAndMerge();
  }

  // ---------- lock screen ----------
  $("#g-keep").checked = !!ls.get(LS.keep);
  $("#g-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("#g-unlock"), msg = $("#g-msg");
    btn.disabled = true; btn.textContent = "Unlocking…"; msg.textContent = "";
    try { await unlock($("#g-pw").value, $("#g-keep").checked); }
    catch (err) { msg.textContent = err.message || "Could not unlock."; $("#g-pw").select(); }
    finally { btn.disabled = false; btn.textContent = "Unlock"; }
  });
  (async () => {
    if (!ls.get(LS.keep)) { $("#g-pw").focus(); return; }
    const form = $("#g-form"); form.hidden = true;
    if (!(await resume())) { form.hidden = false; $("#g-pw").focus(); }
  })();

  // ---------- settings ----------
  const dlg = $("#g-dlg");
  const note = (t, warn = false) => setStatus(t, warn);
  $("#g-open-settings").addEventListener("click", () => {
    const c = cfg();
    $("#g-repo").value = c.owner && c.repo ? `${c.owner}/${c.repo}` : "";
    $("#g-branch").value = c.branch;
    $("#g-tok").value = ""; $("#g-tok").placeholder = ls.get(LS.tok) ? "Saved (enter a new one to replace)" : "github_pat_…";
    dlg.showModal();
  });
  $("#g-close").addEventListener("click", () => dlg.close());
  $("#g-lock-btn").addEventListener("click", async () => {
    if (dirty) await persist();
    await forgetKey(); ls.del(LS.keep);
    location.reload();   // drops the key and everything decrypted from memory
  });
  $("#g-save-sync").addEventListener("click", async () => {
    const [owner, repo] = $("#g-repo").value.trim().replace(/^https:\/\/github\.com\//, "").split("/");
    if (!owner || !repo) return note("Enter the repository as owner/name.", true);
    ls.set(LS.cfg, JSON.stringify({ ...cfg(), owner, repo, branch: $("#g-branch").value.trim() || "main" }));
    const tok = $("#g-tok").value.trim();
    if (tok) await saveToken(tok);
    if (!ls.get(LS.tok)) return note("Add a token to turn sync on.", true);
    remoteSha = null; $("#g-tok").value = "";
    await pullAndMerge();
  });
  $("#g-clear-tok").addEventListener("click", () => { ls.del(LS.tok); clearTimeout(pushTimer); note("Token removed. Saved on this device."); });
  $("#g-export").addEventListener("click", async () => {
    const blob = new Blob([JSON.stringify(await seal(snapshot()))], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `gym-log-${new Date().toISOString().slice(0, 10)}.enc.json`;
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
    note("Older log recovered.");
    pullAndMerge();
  });
  $("#g-forget").addEventListener("click", async () => {
    if (!confirm("Remove the saved log, token and unlock from this browser?")) return;
    Object.values(LS).forEach(ls.del); await forgetKey(); location.reload();
  });

  // Save and sync before the tab goes away, so a closed phone never loses the last set.
  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState !== "hidden" || !S) return;
    if (dirty) await persist();
    if (pushTimer) pushNow();
  });
})();
