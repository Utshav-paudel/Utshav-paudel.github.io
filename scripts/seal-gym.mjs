// Seals the gym tracker into public/gym/vault.enc.json so /gym/ can be hosted on a public repo.
//
// Usage:
//   GYM_PASSWORD='your password' node scripts/seal-gym.mjs path/to/hw12_tracker.html
//
// The input is the tracker page exactly as saved from Claude (the HW12 Tracker artifact).
// Keep that plain file OUT of this repository: the repo is public, and only the sealed
// vault belongs in it. This script holds no password and no tracker content.
//
// What it does:
//   1. Splits the page into styles, markup and script.
//   2. Swaps the tracker's storage for the /gym lock (window.GYM), so the log is
//      encrypted on the device and can sync through the lock.
//   3. Encrypts the bundle with AES-256-GCM, key from PBKDF2-SHA256 (600k iterations).
//
// Re-sealing with the same password keeps the same key, so devices that are set to
// stay unlocked keep working. A new password means every device asks for it again.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { webcrypto as crypto } from "node:crypto";

const ITER = 600000;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(root, "public", "gym", "vault.enc.json");

const src = process.argv[2];
const password = process.env.GYM_PASSWORD || "";
if (!src) fail("Pass the tracker HTML file as the first argument.");
if (password.length < 12) fail("Set GYM_PASSWORD to a password of at least 12 characters.");
if (path.resolve(src).startsWith(root + path.sep)) fail("The plain tracker file is inside this public repo. Move it out first.");

function fail(msg) { console.error(`seal-gym: ${msg}`); process.exit(1); }
function once(text, re, what) {
  const all = [...text.matchAll(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"))];
  if (all.length !== 1) fail(`expected exactly one ${what} in the tracker, found ${all.length}. The tracker's code has changed; update this script.`);
  return all[0];
}

// ---------- 1. split the page ----------
const page = await readFile(src, "utf8");
const styles = [...page.matchAll(/<style>([\s\S]*?)<\/style>/g)];
if (!styles.length) fail("no <style> block found.");
const style = styles.reduce((a, b) => (b[1].length > a[1].length ? b : a));   // the tracker's own sheet, not the host reset
const scriptStart = page.lastIndexOf("<script>"), scriptEnd = page.lastIndexOf("</script>");
if (scriptStart < 0 || scriptEnd < scriptStart) fail("no <script> block found.");
const css = style[1].trim();
const html = page.slice(style.index + style[0].length, scriptStart).trim();
let js = page.slice(scriptStart + "<script>".length, scriptEnd).trim();
const title = (page.match(/<title>([^<]*)<\/title>/) || [, "Gym"])[1];

// ---------- 2. storage: device-only plain storage -> the encrypted lock ----------
const save = once(js, /^function saveLocal\(\)\{.*$/m, "saveLocal()");
js = js.replace(save[0], "function saveLocal(){window.GYM.save({days:st.days,body:st.body})}");
const boot = once(js, /^async function boot\(\)\{[\s\S]*?\n(?=function pickSession\(\))/m, "boot()");
js = js.replace(boot[0], `async function boot(){
  const G=window.GYM,put=o=>{for(const k in st.days)delete st.days[k];for(const k in st.body)delete st.body[k];Object.assign(st.days,(o&&o.days)||{});Object.assign(st.body,(o&&o.body)||{})};
  put(G.load());st.mode='local';st.ready=true;
  G.onStatus=msg;G.onData=o=>{put(o);pickSession();renderAll()};
  msg(G.status());pickSession();renderAll()}
`);
for (const leftover of ["localStorage", "window.claude"]) {
  if (js.includes(leftover)) fail(`the tracker still uses ${leftover} after the storage swap; update this script.`);
}

// ---------- 3. encrypt ----------
const enc = new TextEncoder();
const b64 = (u8) => Buffer.from(u8).toString("base64");
async function deriveKey(pw, salt, iter) {
  const base = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, base,
    { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

// Same password as the vault already in the repo? Then keep its salt, so the key does not change.
let salt = crypto.getRandomValues(new Uint8Array(16)), reused = false;
try {
  const prev = JSON.parse(await readFile(OUT, "utf8"));
  const prevSalt = new Uint8Array(Buffer.from(prev.salt, "base64"));
  const k = await deriveKey(password, prevSalt, prev.iter || ITER);
  await crypto.subtle.decrypt({ name: "AES-GCM", iv: Buffer.from(prev.iv, "base64") }, k, Buffer.from(prev.ct, "base64"));
  if ((prev.iter || ITER) === ITER) { salt = prevSalt; reused = true; }
} catch { /* no vault yet, or a different password: fresh salt */ }

const key = await deriveKey(password, salt, ITER);
const iv = crypto.getRandomValues(new Uint8Array(12));
const savedAt = new Date().toISOString();
const bundle = { v: 1, title, css, html, js, savedAt };
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify(bundle))));
await writeFile(OUT, JSON.stringify({ v: 1, kdf: "PBKDF2-SHA256", iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct), savedAt }));

console.log(`sealed ${path.relative(root, OUT)}: ${(css.length + html.length + js.length).toLocaleString()} characters of tracker, ${reused ? "same key as before" : "new key (every device will ask for the password once)"}`);
