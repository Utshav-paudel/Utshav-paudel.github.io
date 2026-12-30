// Seals a personal training plan for one /gym page, so it can live in this public repo.
//
// Usage:
//   GYM_PASSWORD='the page password' node scripts/seal-gym-plan.mjs path/to/plan.json public/gym/index.html
//
// The plan JSON stays OUT of this repository. The script reads the page's data-gym-salt, derives the
// same key the page uses for its log (PBKDF2-SHA256, 600k iterations) and writes the plan, AES-256-GCM
// encrypted, next to the page as the file named in its data-gym-plan attribute.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { webcrypto as crypto } from "node:crypto";

const ITER = 600000;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [planPath, pagePath] = process.argv.slice(2);
const password = process.env.GYM_PASSWORD || "";
const fail = (m) => { console.error(`seal-gym-plan: ${m}`); process.exit(1); };
if (!planPath || !pagePath) fail("Pass the plan JSON and the page's index.html.");
if (password.length < 8) fail("Set GYM_PASSWORD to the page's password (8 characters or more).");
if (path.resolve(planPath).startsWith(root + path.sep)) fail("The plain plan is inside this public repo. Move it out first.");

const page = await readFile(pagePath, "utf8");
const salt = (page.match(/data-gym-salt="([^"]+)"/) || [])[1];
const out = (page.match(/data-gym-plan="([^"]+)"/) || [])[1];
if (!salt || !out) fail("The page needs data-gym-salt and data-gym-plan on <html>.");
const plan = JSON.parse(await readFile(planPath, "utf8"));
if (!plan.S || !plan.seq) fail("That doesn't look like a plan (no S or seq).");

const enc = new TextEncoder();
const base = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
const key = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: Buffer.from(salt, "base64"), iterations: ITER },
  base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
const iv = crypto.getRandomValues(new Uint8Array(12));
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify(plan))));
if (!out.startsWith("/gym/")) fail("data-gym-plan must be a path under /gym/.");
const target = path.join(root, "public", out);
await writeFile(target, JSON.stringify({ v: 1, kdf: "PBKDF2-SHA256", iter: ITER, salt, iv: Buffer.from(iv).toString("base64"), ct: Buffer.from(ct).toString("base64") }));
console.log(`sealed ${path.relative(root, target)}`);
