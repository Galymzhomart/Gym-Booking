// tests/password_reset_e2e.js (Ruslan). End-to-end check of "Forgot password?" + 2FA against a RUNNING server.
// Needs MAIL_MODE=outbox on the server (it reads outbox/latest-reset-link.txt) and a test database
// with the demo accounts and 2FA keys (enroll_2fa.sql). It uses a DATABASE ADMIN connection only to
// read the 2FA key (to compute the code), to age a link and to show evidence. Run on a TEST copy only.
//
//   set BASE_URL=http://localhost:3000
//   set ADMIN_DATABASE_URL=postgres://postgres:PASSWORD@localhost:5432/gym_booking_integration
//   set TEST_USER=ayan  TEST_PASSWORD=Member#Demo1  TEST_EMAIL=ayan@gym.test
//   set TEST_USER2=dana TEST_EMAIL2=dana@gym.test
//   node tests/password_reset_e2e.js
//
// The password of TEST_USER is changed during the run and restored at the end.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { Client } = require("pg");

const BASE = process.env.BASE_URL || "http://localhost:3000";
const ADMIN = process.env.ADMIN_DATABASE_URL;
const U1 = process.env.TEST_USER || "ayan", P1 = process.env.TEST_PASSWORD || "Member#Demo1", E1 = process.env.TEST_EMAIL || "ayan@gym.test";
const U2 = process.env.TEST_USER2 || "dana", E2 = process.env.TEST_EMAIL2 || "dana@gym.test";
const NEWPW = "Fresh#Pass2026", NEWPW2 = "Second#Pass2026";
const OUTBOX = path.join(__dirname, "..", "outbox");
if (!ADMIN) { console.error("Set ADMIN_DATABASE_URL"); process.exit(2); }

let passed = 0, failed = 0;
const rows = [];
function check(id, title, cond, detail = "") {
  (cond ? passed++ : failed++);
  rows.push({ id, title, ok: !!cond, detail });
  console.log(`${cond ? "PASS" : "FAIL"}  ${id}  ${title}${detail ? "  -> " + detail : ""}`);
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

class Client1 {                       // a tiny cookie-keeping HTTP client = one browser
  constructor(lang = "en") { this.cookie = ""; this.lang = lang; }
  async call(method, url, body) {
    const res = await fetch(BASE + url, {
      method,
      headers: { "Content-Type": "application/json", "Accept-Language": this.lang, ...(this.cookie ? { Cookie: this.cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const set = res.headers.getSetCookie?.() || [];
    for (const c of set) {
      const pair = c.split(";")[0];
      if (/^gym\.sid=;?$/.test(pair) || /Expires=Thu, 01 Jan 1970/i.test(c)) this.cookie = "";
      else this.cookie = pair;
    }
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  }
}

function totp(secret, step) {
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac("sha1", secret).update(msg).digest();
  const off = h[19] & 15;
  const bin = ((h[off] & 127) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3];
  return String(bin % 1000000).padStart(6, "0");
}

(async () => {
  const db = new Client({ connectionString: ADMIN }); await db.connect();
  const q = (sql, p) => db.query(sql, p).then(r => r.rows);
  const userId = async (u) => (await q("SELECT user_id FROM app_users WHERE username=$1", [u]))[0].user_id;
  // A fresh code for the user: reset the replay counter, compute the code of the current step.
  async function freshCode(u) {
    const id = await userId(u);
    await q("UPDATE app_user_totp SET last_used_step=0, failed_attempts=0, locked_until=NULL WHERE user_id=$1", [id]);
    const secret = (await q("SELECT secret FROM app_user_totp WHERE user_id=$1", [id]))[0].secret;
    return totp(secret, Math.floor(Date.now() / 30000));
  }
  async function fullLogin(c, user, pw) {
    const a = await c.call("POST", "/api/login", { username: user, password: pw });
    if (a.status !== 200) return { a };
    const b = await c.call("POST", "/api/login/2fa", { code: await freshCode(user) });
    return { a, b };
  }
  async function mailedToken(email) {
    await sleep(400);                                    // e-mail is written after the HTTP answer
    const f = path.join(OUTBOX, "latest-reset-link.txt");
    const [to, link] = fs.readFileSync(f, "utf8").trim().split("\n");
    return { to, token: (link.match(/#reset-password=([A-Za-z0-9_-]+)/) || [])[1], link };
  }
  fs.rmSync(OUTBOX, { recursive: true, force: true });
  await q("DELETE FROM app_password_resets WHERE user_id IN ($1,$2)", [await userId(U1), await userId(U2)]);

  // ---- A. normal reset
  const old = new Client1();
  let r = await fullLogin(old, U1, P1);
  check("R01", "login with password + 2FA works before reset", r.b?.status === 200 && r.b.data.user?.role, JSON.stringify(r.b?.data));

  const anon = new Client1("ru");
  r = await anon.call("POST", "/api/password/forgot", { email: "not-an-email" });
  check("R02", "bad e-mail format -> 400 EMAIL_FORMAT", r.status === 400 && r.data.code === "EMAIL_FORMAT", r.data.error);

  const unknown = await anon.call("POST", "/api/password/forgot", { email: "nobody@gym.test" });
  check("R03", "unknown e-mail -> 200 RESET_SENT, no e-mail written", unknown.status === 200 && unknown.data.code === "RESET_SENT" && !fs.existsSync(path.join(OUTBOX, "latest-reset-link.txt")));

  const known = await anon.call("POST", "/api/password/forgot", { email: E1.toUpperCase() });
  check("R04", "known e-mail (any letter case) -> same answer as unknown", known.status === 200 && JSON.stringify(known.data) === JSON.stringify(unknown.data), known.data.message);
  const mail1 = await mailedToken(E1);
  check("R05", "link written to test mailbox, addressed to the account e-mail", mail1.to === E1 && mail1.token?.length === 43 && mail1.link.includes("#reset-password="));
  const eml = fs.readdirSync(OUTBOX).filter(f => f.endsWith(".eml"));
  const emlText = eml.length ? fs.readFileSync(path.join(OUTBOX, eml[0]), "utf8") : "";
  check("R06", "mail text follows Accept-Language (ru)", /Восстановление пароля|=D0=92|Subject: =\?UTF-8\?/.test(emlText) && emlText.includes("Subject:"), eml[0]);

  const stored = await q("SELECT encode(token_hash,'hex') h, expires_at - created_at AS ttl FROM app_password_resets WHERE user_id=$1 ORDER BY reset_id DESC LIMIT 1", [await userId(U1)]);
  check("R07", "database keeps only the SHA-256 hash, not the token; ttl = 30 min",
    stored[0].h === crypto.createHash("sha256").update(mail1.token).digest("hex") && !JSON.stringify(stored).includes(mail1.token) && stored[0].ttl.minutes === 30);

  r = await anon.call("POST", "/api/password/reset/check", { token: mail1.token });
  check("R08", "check: link valid", r.status === 200 && r.data.valid === true);
  r = await anon.call("POST", "/api/password/reset/check", { token: "x".repeat(43) });
  check("R09", "check: unknown token -> 400 RESET_INVALID", r.status === 400 && r.data.code === "RESET_INVALID");

  r = await anon.call("POST", "/api/password/reset", { token: mail1.token, password: "short1" });
  check("R10", "weak password (short) -> 400 PASSWORD_WEAK", r.status === 400 && r.data.code === "PASSWORD_WEAK");
  r = await anon.call("POST", "/api/password/reset", { token: mail1.token, password: "onlyletterspassword" });
  check("R11", "weak password (no digit) -> 400 PASSWORD_WEAK", r.status === 400 && r.data.code === "PASSWORD_WEAK");
  r = await anon.call("POST", "/api/password/reset", { token: mail1.token, password: NEWPW, confirmPassword: NEWPW + "x" });
  check("R12", "different confirmation -> 400 PASSWORD_MISMATCH", r.status === 400 && r.data.code === "PASSWORD_MISMATCH");
  r = await anon.call("POST", "/api/password/reset", { token: mail1.token, password: P1 });
  check("R13", "new password equal to old -> 400 PASSWORD_SAME", r.status === 400 && r.data.code === "PASSWORD_SAME");
  r = await anon.call("POST", "/api/password/reset/check", { token: mail1.token });
  check("R14", "failed attempts did not burn the link", r.status === 200 && r.data.valid === true);

  const kk = new Client1("kk");
  r = await kk.call("POST", "/api/password/reset", { token: mail1.token, password: NEWPW, confirmPassword: NEWPW });
  check("R15", "reset OK -> 200 PASSWORD_CHANGED (kk text)", r.status === 200 && r.data.code === "PASSWORD_CHANGED" && /Құпиясөз/.test(r.data.message), r.data.message);

  r = await old.call("GET", "/api/me");
  check("R16", "session opened before the reset is closed", r.data.user === null);
  r = await old.call("GET", "/api/bookings");
  check("R17", "old session cannot read data -> 401", r.status === 401);

  // ---- B. used link
  r = await anon.call("POST", "/api/password/reset", { token: mail1.token, password: NEWPW2 });
  check("R18", "same link again -> 410 RESET_USED", r.status === 410 && r.data.code === "RESET_USED", r.data.error);
  r = await anon.call("POST", "/api/password/reset/check", { token: mail1.token });
  check("R19", "check of used link -> 410 RESET_USED", r.status === 410 && r.data.code === "RESET_USED");
  const stillNew = await new Client1().call("POST", "/api/login", { username: U1, password: NEWPW });
  check("R20", "second use did not change the password", stillNew.status === 200);

  // ---- C. login after reset
  r = await new Client1().call("POST", "/api/login", { username: U1, password: P1 });
  check("R21", "OLD password is rejected -> 401", r.status === 401 && !r.data.twoFactorRequired, r.data.error);
  const fresh = new Client1();
  r = await fresh.call("POST", "/api/login", { username: U1, password: NEWPW });
  check("R22", "NEW password is accepted but only as step 1 (2FA_REQUIRED)", r.status === 200 && r.data.code === "2FA_REQUIRED" && r.data.user === undefined);
  r = await fresh.call("GET", "/api/bookings");
  check("R23", "before the code: data closed -> 401 2FA_REQUIRED", r.status === 401 && r.data.code === "2FA_REQUIRED");
  r = await fresh.call("POST", "/api/login/2fa", { code: "000000" });
  check("R24", "wrong code -> 401 2FA_INVALID", r.status === 401 && r.data.code === "2FA_INVALID");
  r = await fresh.call("POST", "/api/login/2fa", { code: await freshCode(U1) });
  check("R25", "correct code -> logged in", r.status === 200 && r.data.user?.role === "Member");
  r = await fresh.call("GET", "/api/me");
  check("R26", "after 2FA the session is a real login (/api/me returns the user)", r.status === 200 && r.data.user?.role === "Member");
  const a2 = await q("SELECT enabled FROM app_user_totp WHERE user_id=$1", [await userId(U1)]);
  check("R27", "2FA stays enabled after the reset", a2[0].enabled === true);

  // ---- D. expired link
  r = await anon.call("POST", "/api/password/forgot", { email: E2 });
  const mail2 = await mailedToken(E2);
  await q("UPDATE app_password_resets SET created_at = now() - interval '31 minutes', expires_at = now() - interval '1 minute' WHERE token_hash = digest($1,'sha256')", [mail2.token]);
  r = await anon.call("POST", "/api/password/reset/check", { token: mail2.token });
  check("R28", "expired link: check -> 410 RESET_EXPIRED", r.status === 410 && r.data.code === "RESET_EXPIRED");
  r = await anon.call("POST", "/api/password/reset", { token: mail2.token, password: NEWPW });
  check("R29", "expired link: reset -> 410 RESET_EXPIRED, password unchanged", r.status === 410 && r.data.code === "RESET_EXPIRED");
  const p2 = (await q("SELECT user_id FROM app_login($1,$2)", [U2, NEWPW]));
  check("R30", "dana's password was not changed by the expired link", p2.length === 0);

  // ---- E. newer link cancels older one
  await anon.call("POST", "/api/password/forgot", { email: E2 });
  const first = await mailedToken(E2);
  const kk2 = new Client1("en");
  await kk2.call("POST", "/api/password/forgot", { email: E2 });
  const second = await mailedToken(E2);
  r = await anon.call("POST", "/api/password/reset/check", { token: first.token });
  check("R31", "a new request expires the older link", second.token !== first.token && r.status === 410 && r.data.code === "RESET_EXPIRED");
  r = await anon.call("POST", "/api/password/reset/check", { token: second.token });
  check("R32", "the newest link is valid", r.status === 200);

  // ---- F. parallel double submit: exactly one wins
  const [x, y] = await Promise.all([
    new Client1().call("POST", "/api/password/reset", { token: second.token, password: NEWPW2 }),
    new Client1().call("POST", "/api/password/reset", { token: second.token, password: NEWPW2 })
  ]);
  const codes = [x, y].map(v => v.data.code).sort();
  check("R33", "two parallel submits: one PASSWORD_CHANGED, one RESET_USED", codes.join() === "PASSWORD_CHANGED,RESET_USED", codes.join());

  // ---- G. database rights and limits
  const gym = new Client({ connectionString: ADMIN.replace(/\/\/[^@]*@/, "//gym_app:" + (process.env.GYM_APP_PASSWORD || "gymapp") + "@") });
  let denied = [];
  try {
    await gym.connect();
    for (const t of ["app_password_resets", "app_users", "app_user_totp"]) {
      try { await gym.query(`SELECT 1 FROM ${t} LIMIT 1`); denied.push(t + ":ALLOWED"); } catch (e) { denied.push(t + ":" + e.code); }
    }
  } catch (e) { denied.push("connect:" + e.message); }
  await gym.end().catch(() => {});
  check("R34", "gym_app cannot read app_password_resets / app_users / app_user_totp (42501)", denied.every(d => d.endsWith(":42501")), denied.join(" "));

  const count = (await q("SELECT count(*)::int c FROM app_password_resets WHERE user_id=$1 AND created_at > now() - interval '1 hour'", [await userId(U2)]))[0].c;
  await q("UPDATE app_password_resets SET created_at = now() - interval '2 hours', expires_at = now() - interval '1 hour 59 minutes' WHERE user_id=$1", [await userId(U2)]);
  fs.rmSync(path.join(OUTBOX, "latest-reset-link.txt"), { force: true });
  const gate = new Client1();
  // DB limit: 3 links per hour. Create them straight through the function to avoid the HTTP limiter.
  const hashes = [1, 2, 3, 4].map(i => crypto.createHash("sha256").update("limit-test-" + i).digest());
  const got = [];
  for (const h of hashes) got.push((await q("SELECT count(*)::int c FROM app_password_reset_request($1,$2,30)", [E2, h]))[0].c);
  check("R35", "database limit: 4th link within one hour is refused (1,1,1,0)", got.join() === "1,1,1,0", got.join() + " (links before: " + count + ")");

  // ---- H. HTTP limiter (last: it blocks this client for 15 minutes)
  const lim = [];
  for (let i = 0; i < 4; i++) lim.push((await gate.call("POST", "/api/password/forgot", { email: "spam@gym.test" })).status);
  check("R36", "per-e-mail limit: 4th request in 15 min -> 429", lim.join() === "200,200,200,429", lim.join());

  // ---- restore test account
  const restoreId = await userId(U1);
  await q("UPDATE app_users SET password_hash = crypt($2, gen_salt('bf')) WHERE user_id=$1", [restoreId, P1]);
  await q("UPDATE app_users SET password_hash = crypt($2, gen_salt('bf')) WHERE username=$1", [U2, process.env.TEST_PASSWORD2 || "Member#Demo2"]);
  await q("UPDATE app_user_totp SET last_used_step=0, failed_attempts=0, locked_until=NULL");
  await q("DELETE FROM app_password_resets");
  await db.end();

  console.log(`\n${passed} passed, ${failed} failed`);
  fs.writeFileSync(path.join(__dirname, "password_reset_results.json"), JSON.stringify({ at: new Date().toISOString(), passed, failed, rows }, null, 2));
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error("Test run crashed:", e); process.exit(2); });
