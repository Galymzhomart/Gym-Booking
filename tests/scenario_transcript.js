// tests/scenario_transcript.js (Ruslan). Prints the whole scenario "forgot password -> e-mail -> new password -> login with 2FA"
// as a readable request/answer log (tokens and codes are masked). Same environment variables as password_reset_e2e.js.
// Use: node tests/scenario_transcript.js > scenario_log.txt      (the account password is restored at the end)
const crypto = require("crypto"), fs = require("fs"), path = require("path");
const { Client } = require("pg");
const BASE = process.env.BASE_URL || "http://localhost:3000";
const U = process.env.TEST_USER || "ayan", OLD = process.env.TEST_PASSWORD || "Member#Demo1", EMAIL = process.env.TEST_EMAIL || "ayan@gym.test";
const NEW = "Fresh#Pass2026";
const OUT = path.join(__dirname, "..", "outbox", "latest-reset-link.txt");
let cookie = "", n = 0;
const mask = (s) => String(s).replace(/[A-Za-z0-9_-]{43}/g, "<token>");
async function call(method, url, body, note) {
  const res = await fetch(BASE + url, { method, headers: { "Content-Type": "application/json", "Accept-Language": "ru", ...(cookie ? { Cookie: cookie } : {}) }, body: body && JSON.stringify(body) });
  for (const c of res.headers.getSetCookie?.() || []) cookie = c.split(";")[0];
  const data = await res.text();
  const shown = body ? JSON.stringify(body, (k, v) => (k === "password" || k === "confirmPassword") ? "<hidden>" : k === "code" ? "<6 digits>" : k === "token" ? "<token>" : v) : "";
  console.log(`${++n}. ${note}\n   ${method} ${url} ${shown}\n   -> HTTP ${res.status} ${mask(data)}\n`);
  return { status: res.status, data: JSON.parse(data || "{}") };
}
(async () => {
  const db = new Client({ connectionString: process.env.ADMIN_DATABASE_URL }); await db.connect();
  const code = async () => {
    const id = (await db.query("SELECT user_id FROM app_users WHERE username=$1", [U])).rows[0].user_id;
    await db.query("UPDATE app_user_totp SET last_used_step=0, failed_attempts=0, locked_until=NULL WHERE user_id=$1", [id]);
    const sec = (await db.query("SELECT secret FROM app_user_totp WHERE user_id=$1", [id])).rows[0].secret;
    const m = Buffer.alloc(8); m.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
    const h = crypto.createHmac("sha1", sec).update(m).digest(), o = h[19] & 15;
    return String((((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6).padStart(6, "0");
  };
  fs.rmSync(OUT, { force: true });
  console.log(`Scenario log ${new Date().toISOString()}  server ${BASE}  account ${U}\n`);
  await call("POST", "/api/password/forgot", { email: EMAIL }, "User enters the e-mail on the 'Forgot password?' form");
  await new Promise(r => setTimeout(r, 500));
  const [to, link] = fs.readFileSync(OUT, "utf8").trim().split("\n");
  console.log(`   [test mailbox] letter for ${to}; link: ${mask(link)}\n`);
  const token = link.split("#reset-password=")[1];
  await call("POST", "/api/password/reset/check", { token }, "The new-password screen opens from the link and checks it");
  await call("POST", "/api/password/reset", { token, password: NEW, confirmPassword: NEW }, "User sets the new password");
  cookie = "";
  await call("POST", "/api/login", { username: U, password: OLD }, "Login with the OLD password");
  await call("POST", "/api/login", { username: U, password: NEW }, "Login with the NEW password (step 1)");
  await call("GET", "/api/bookings", undefined, "Data is closed until the code is entered");
  await call("POST", "/api/login/2fa", { code: await code() }, "User enters the 2FA code (step 2)");
  await call("GET", "/api/me", undefined, "Session is a real login now");
  await call("POST", "/api/password/reset", { token, password: "Another#Pass1" }, "The same link is opened again");
  await db.query("UPDATE app_users SET password_hash = crypt($2, gen_salt('bf')) WHERE username=$1", [U, OLD]);
  await db.query("UPDATE app_user_totp SET last_used_step=0"); await db.query("DELETE FROM app_password_resets");
  await db.end();
})().catch(e => { console.error(e); process.exit(2); });
