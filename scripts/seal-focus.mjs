// Seals Focus Board data into public/focus/vault.enc.json, the encrypted file /focus/ opens.
// Use it to set or reset the board's password, or to load new lessons and applications.
//
// Usage:
//   FOCUS_PASSWORD='your password' node scripts/seal-focus.mjs path/to/focus-data.json
//   FOCUS_PASSWORD='your password' node scripts/seal-focus.mjs --empty
//
// `--empty` writes a board with no lessons or applications. It is the only way to reset a
// forgotten password: the old vault cannot be opened without the old password, so its
// contents cannot be carried over.
//
// Keep focus-data.json OUT of this repository. The repo is public, and only the sealed
// vault belongs in it. This script holds no password and no board content.
//
// focus-data.json:
//   {
//     "trek":      { "start": "2026-12-15", "days": 2, "lessons": [1, 2], "minimum": "One lesson each evening." },
//     "lessons":   [ { "id": "lesson-1", "num": 1, "title": "...", "track": "Fundamentals", "minutes": 25,
//                      "url": "https://...", "trekDay": 1 } ],
//     "apps":      [ { "id": "app-acme", "section": "send", "kind": "job", "company": "Acme", "title": "ML Engineer",
//                      "flags": [], "to": "jobs@acme.com", "fit": 8, "date": "2026-12-14", "age": 0,
//                      "gmail": "https://...", "posting": "https://...", "notion": "https://...", "snippet": "..." } ],
//     "checklist": [ { "id": "check-1", "title": "Download lessons for offline reading" } ],
//     "progress":  {}
//   }
//   trek.lessons lists one lesson number per day, in order. section is send, portal or waiting.
//   kind is job, pitch or followup. Links must start with https://.
//
// Same encryption as the page: AES-256-GCM, key from PBKDF2-SHA256 with 600,000 iterations.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { webcrypto as crypto } from "node:crypto";

const ITER = 600000;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(root, "public", "focus", "vault.enc.json");

function fail(msg) { console.error(`seal-focus: ${msg}`); process.exit(1); }

const arg = process.argv[2];
const password = process.env.FOCUS_PASSWORD || "";
if (!arg) fail("Pass the data file as the first argument, or --empty.");
if (password.length < 12) fail("Set FOCUS_PASSWORD to a password of at least 12 characters.");

// ---------- 1. load ----------
let data;
if (arg === "--empty") {
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  data = { trek: { start: today, days: 0, lessons: [], minimum: "" }, lessons: [], apps: [], checklist: [], progress: {} };
} else {
  if (path.resolve(arg).startsWith(root + path.sep)) fail("The plain data file is inside this public repo. Move it out first.");
  try { data = JSON.parse(await readFile(arg, "utf8")); } catch (e) { fail(`could not read ${arg}: ${e.message}`); }
}

// ---------- 2. check it against what the page needs, so a bad file cannot break the board ----------
const problems = [];
const need = (ok, msg) => { if (!ok) problems.push(msg); };
const isStr = (v) => typeof v === "string" && v.length > 0;
const isHttps = (v) => v == null || v === "" || /^https:\/\//i.test(v);
const unique = (list, key, what) => {
  const seen = new Set();
  for (const item of list) { need(!seen.has(item[key]), `${what} ${key} "${item[key]}" is used twice`); seen.add(item[key]); }
};

data.progress ??= {};
for (const key of ["lessons", "apps", "checklist"]) need(Array.isArray(data[key]), `"${key}" must be a list`);
need(data.trek && typeof data.trek === "object", `"trek" is missing`);
need(typeof data.progress === "object" && !Array.isArray(data.progress), `"progress" must be an object`);
if (problems.length) fail(problems.join("\n  "));

data.lessons.forEach((l, i) => {
  const at = `lessons[${i}]`;
  need(isStr(l.id), `${at}.id is missing`);
  need(Number.isInteger(l.num), `${at}.num must be a whole number`);
  need(isStr(l.title), `${at}.title is missing`);
  need(isStr(l.track), `${at}.track is missing`);
  need(Number.isFinite(l.minutes), `${at}.minutes must be a number`);
  need(isHttps(l.url), `${at}.url must start with https://`);
});
unique(data.lessons, "id", "lesson");
unique(data.lessons, "num", "lesson");

data.apps.forEach((a, i) => {
  const at = `apps[${i}]`;
  need(isStr(a.id), `${at}.id is missing`);
  need(["send", "portal", "waiting"].includes(a.section), `${at}.section must be send, portal or waiting`);
  need(isStr(a.kind), `${at}.kind is missing`);
  need(isStr(a.company), `${at}.company is missing`);
  need(isStr(a.title), `${at}.title is missing`);
  need(Array.isArray(a.flags), `${at}.flags must be a list (use [] for none)`);
  for (const link of ["gmail", "posting", "notion"]) need(isHttps(a[link]), `${at}.${link} must start with https://`);
});
unique(data.apps, "id", "application");

data.checklist.forEach((c, i) => {
  need(isStr(c.id), `checklist[${i}].id is missing`);
  need(isStr(c.title), `checklist[${i}].title is missing`);
});
unique(data.checklist, "id", "checklist item");

const trek = data.trek;
need(/^\d{4}-\d{2}-\d{2}$/.test(trek.start || ""), `trek.start must be a date like 2026-12-15`);
need(Number.isInteger(trek.days) && trek.days >= 0, `trek.days must be a whole number, 0 or more`);
need(Array.isArray(trek.lessons), `trek.lessons must be a list of lesson numbers`);
need(typeof trek.minimum === "string", `trek.minimum must be text (use "" for none)`);
if (Array.isArray(trek.lessons)) {
  need(trek.lessons.length >= (trek.days || 0), `trek.lessons needs one lesson number per day (${trek.days} days, ${trek.lessons.length} lessons)`);
  const nums = new Set(data.lessons.map((l) => l.num));
  for (const n of trek.lessons) need(nums.has(n), `trek.lessons names lesson ${n}, which is not in "lessons"`);
}
if (problems.length) fail(`the data file has ${problems.length} problem(s):\n  ${problems.join("\n  ")}`);

// ---------- 3. encrypt ----------
const enc = new TextEncoder();
const b64 = (u8) => Buffer.from(u8).toString("base64");
const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const base = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
const key = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITER }, base,
  { name: "AES-GCM", length: 256 }, false, ["encrypt"]);

data.savedAt = new Date().toISOString();
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify(data))));
await writeFile(OUT, JSON.stringify({ v: 1, kdf: "PBKDF2-SHA256", iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct), savedAt: data.savedAt }));

console.log(`sealed ${path.relative(root, OUT)}: ${data.lessons.length} lessons, ${data.apps.length} applications, ${data.checklist.length} checklist items`);
