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

for (let i = 0; i < 60; i++) {
  const res = await fetch(`https://api.netlify.com/api/v1/sites/${SITE_ID}/deploys?per_page=1`, { headers });
  const [d] = await res.json();
  console.log(d.state, d.error_message ?? "", d.deploy_url ?? "");
  if (d.state === "ready" || d.state === "error") process.exit(d.state === "ready" ? 0 : 1);
  await new Promise((r) => setTimeout(r, 15000));
}
process.exit(2);