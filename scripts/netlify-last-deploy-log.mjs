import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SITE_ID = "cca88477-d05d-4c25-b9f3-cc6dd6f57303";

function token() {
  const cfg = JSON.parse(
    fs.readFileSync(path.join(os.homedir(), "AppData", "Roaming", "netlify", "Config", "config.json"), "utf8"),
  );
  return cfg.users[cfg.userId].auth.token;
}

const headers = { Authorization: `Bearer ${token()}` };
const res = await fetch(`https://api.netlify.com/api/v1/sites/${SITE_ID}/deploys?per_page=1`, { headers });
const [d] = await res.json();
console.log("deploy", d.id, d.state, d.commit_ref?.slice(0, 7));
const logRes = await fetch(`https://api.netlify.com/api/v1/deploys/${d.id}/log`, { headers });
console.log(await logRes.text());