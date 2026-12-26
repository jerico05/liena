/** Met à jour une variable Render (valeur lue depuis .env, jamais affichée). */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SERVICE_ID = "srv-dcnpn3nb9u1s73ctcd7g";
const keyName = process.argv[2];
if (!keyName) {
  console.error("Usage: node scripts/render-set-env.mjs KEY");
  process.exit(1);
}

function loadEnv() {
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) throw new Error(".env introuvable");
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i < 0) continue;
    const key = t.slice(0, i).trim();
    let val = t.slice(i + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}

function renderKey() {
  const raw = fs.readFileSync(path.join(os.homedir(), ".render", "cli.yaml"), "utf8");
  const m = raw.match(/^\s*key:\s*(\S+)/m);
  if (!m) throw new Error("render login requis");
  return m[1];
}

loadEnv();
const value = process.env[keyName];
if (!value) {
  console.error(`${keyName} absent dans .env`);
  process.exit(1);
}

const res = await fetch(
  `https://api.render.com/v1/services/${SERVICE_ID}/env-vars/${encodeURIComponent(keyName)}`,
  {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${renderKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ value }),
  },
);

if (!res.ok) {
  console.error("Échec", res.status, await res.text());
  process.exit(1);
}
console.log(`${keyName} mis à jour sur Render (${value.length} caractères).`);