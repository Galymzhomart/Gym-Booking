// tests/admin_e2e.js (Ruslan). End-to-end check of the admin panel (roles + CRUD of trainers and sessions) against a RUNNING server.
// Run on a TEST copy of the database only: it creates fixture rows (member M-ADT1, users adt_*, trainers "ADT ...",
// sessions in the hall "ADT Hall") and removes them at the start and at the end of every run.
//
//   set BASE_URL=http://localhost:3000
//   set ADMIN_DATABASE_URL=postgres://postgres:PASSWORD@localhost:5432/gym_booking_integration
//   set GYM_APP_PASSWORD=password_of_gym_app      (optional: enables the direct-SQL checks)
//   npm run test:admin
const crypto = require("crypto");
const { Client } = require("pg");

const BASE = process.env.BASE_URL || "http://localhost:3000";
const ADMIN = process.env.ADMIN_DATABASE_URL;
const PW = process.env.ADMIN_TEST_PASSWORD || "Ad!" + crypto.randomBytes(9).toString("hex");   // random test password, not stored anywhere
if (!ADMIN) { console.error("Set ADMIN_DATABASE_URL"); process.exit(2); }

let passed = 0, failed = 0;
function check(id, title, cond, detail = "") {
  (cond ? passed++ : failed++);
  console.log(`${cond ? "PASS" : "FAIL"}  ${id}  ${title}${detail ? "  -> " + detail : ""}`);
}

class Browser {
  constructor(lang = "ru") { this.cookie = ""; this.lang = lang; }
  async call(method, url, body) {
    const res = await fetch(BASE + url, {
      method,
      headers: { "Content-Type": "application/json", "Accept-Language": this.lang, ...(this.cookie ? { Cookie: this.cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    for (const c of res.headers.getSetCookie?.() || []) {
      const pair = c.split(";")[0];
      this.cookie = /^gym\.sid=;?$/.test(pair) || /Expires=Thu, 01 Jan 1970/i.test(c) ? "" : pair;
    }
    return { status: res.status, data: await res.json().catch(() => ({})) };
  }
}
function totp(secret, step) {
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac("sha1", secret).update(msg).digest();
  const off = h[19] & 15;
  const bin = ((h[off] & 127) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3];
  return String(bin % 1000000).padStart(6, "0");
}
const pad = (n) => String(n).padStart(2, "0");
// local Asia/Almaty "YYYY-MM-DDTHH:mm" for today + n days (Almaty is UTC+5 all year)
const local = (today, n, h, m = 0) => {
  const d = new Date(today + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n);
  return `${d.toISOString().slice(0, 10)}T${pad(h)}:${pad(m)}`;
};

(async () => {
  const db = new Client({ connectionString: ADMIN }); await db.connect();
  const q = (sql, p) => db.query(sql, p).then(r => r.rows);
  const today = (await q("SELECT to_char((now() AT TIME ZONE 'Asia/Almaty')::date, 'YYYY-MM-DD') AS d"))[0].d;

  async function cleanup() {
    await q("DELETE FROM bookings WHERE member_id = 'M-ADT1' OR session_id IN (SELECT session_id FROM sessions WHERE location LIKE 'ADT Hall%')");
    await q("DELETE FROM app_user_totp WHERE user_id IN (SELECT user_id FROM app_users WHERE username LIKE 'adt\\_%')");
    await q("DELETE FROM app_sessions WHERE sess::text LIKE '%M-ADT1%'").catch(() => {});
    await q("DELETE FROM app_users WHERE username LIKE 'adt\\_%'");
    await q("DELETE FROM sessions WHERE location LIKE 'ADT Hall%'");
    await q("DELETE FROM trainers WHERE full_name LIKE 'ADT %'");
    await q("DELETE FROM members WHERE member_id = 'M-ADT1'");
  }
  await cleanup();

  // ---------- fixtures ----------
  await q("INSERT INTO members (member_id, full_name, membership_status, membership_expiry) VALUES ('M-ADT1','Admin Test Member','Active',(now() AT TIME ZONE 'Asia/Almaty')::date + 90)");
  await q("INSERT INTO app_users (username, password_hash, role, member_id) VALUES ('adt_mem', crypt($1, gen_salt('bf')), 'Member', 'M-ADT1')", [PW]);
  await q("INSERT INTO app_users (username, password_hash, role, member_id) VALUES ('adt_rec', crypt($1, gen_salt('bf')), 'Reception', NULL)", [PW]);
  await q("INSERT INTO app_users (username, password_hash, role, member_id) VALUES ('adt_admin', crypt($1, gen_salt('bf')), 'Admin', NULL)", [PW]);
  await q("INSERT INTO app_user_totp (user_id, secret) SELECT user_id, gen_random_bytes(20) FROM app_users WHERE username LIKE 'adt\\_%'");

  async function login(user, lang = "ru") {
    const b = new Browser(lang);
    const id = (await q("SELECT user_id FROM app_users WHERE username=$1", [user]))[0].user_id;
    const a = await b.call("POST", "/api/login", { username: user, password: PW });
    if (a.status !== 200) throw new Error(`login ${user}: ${a.status} ${JSON.stringify(a.data)}`);
    await q("UPDATE app_user_totp SET last_used_step=0, failed_attempts=0, locked_until=NULL WHERE user_id=$1", [id]);
    const secret = (await q("SELECT secret FROM app_user_totp WHERE user_id=$1", [id]))[0].secret;
    const c = await b.call("POST", "/api/login/2fa", { code: totp(secret, Math.floor(Date.now() / 30000)) });
    if (c.status !== 200) throw new Error(`2fa ${user}: ${c.status} ${JSON.stringify(c.data)}`);
    return { b, role: c.data.user.role };
  }
  const adm = await login("adt_admin"), rec = await login("adt_rec"), mem = await login("adt_mem");
  const admKk = (await login("adt_admin", "kk")).b, admEn = (await login("adt_admin", "en")).b;
  const A = adm.b, R = rec.b, M = mem.b, anon = new Browser();
  check("L01", "login returns the role Admin for the admin account", adm.role === "Admin", adm.role);

  // ---------- A. who may open the admin API ----------
  const routes = [
    ["GET", "/api/admin/trainers"], ["POST", "/api/admin/trainers", { fullName: "ADT Hack", specialization: "X" }],
    ["PUT", "/api/admin/trainers/T-1", { fullName: "ADT Hack", specialization: "X", isActive: true }], ["DELETE", "/api/admin/trainers/T-1"],
    ["GET", "/api/admin/sessions"], ["POST", "/api/admin/sessions", { trainerId: "T-1", start: local(today, 5, 10), end: local(today, 5, 11), location: "ADT Hall" }],
    ["PUT", "/api/admin/sessions/S-1", { trainerId: "T-1", start: local(today, 5, 10), end: local(today, 5, 11), location: "ADT Hall" }], ["DELETE", "/api/admin/sessions/S-1"]
  ];
  let bad = [];
  for (const [m, u, body] of routes) { const r = await anon.call(m, u, body); if (r.status !== 401) bad.push(`${m} ${u}=${r.status}`); }
  check("A01", "no login: all 8 admin routes answer 401", bad.length === 0, bad.join("; "));
  bad = [];
  for (const [m, u, body] of routes) { const r = await M.call(m, u, body); if (r.status !== 403) bad.push(`${m} ${u}=${r.status}`); }
  check("A02", "Member: all 8 admin routes answer 403", bad.length === 0, bad.join("; "));
  bad = [];
  for (const [m, u, body] of routes) { const r = await R.call(m, u, body); if (r.status !== 403) bad.push(`${m} ${u}=${r.status}`); }
  check("A03", "Reception: all 8 admin routes answer 403", bad.length === 0, bad.join("; "));
  check("A04", "nothing was created by Member / Reception", (await q("SELECT count(*)::int AS n FROM trainers WHERE full_name = 'ADT Hack'"))[0].n === 0);
  let r = await A.call("GET", "/api/admin/trainers");
  check("A05", "Admin: GET trainers -> 200 and a list", r.status === 200 && Array.isArray(r.data.trainers), String(r.status));
  r = await A.call("GET", "/api/admin/sessions");
  check("A06", "Admin: GET sessions -> 200 and a list", r.status === 200 && Array.isArray(r.data.sessions), String(r.status));
  r = await A.call("GET", "/api/bookings");
  check("A07", "Admin cannot read the bookings list (403); Member and Reception still can", r.status === 403
    && (await M.call("GET", "/api/bookings")).status === 200 && (await R.call("GET", "/api/bookings")).status === 200, String(r.status));
  r = await M.call("GET", "/api/me");
  check("A08", "/api/me shows the role of the logged in user", r.data.user?.role === "Member" && (await A.call("GET", "/api/me")).data.user?.role === "Admin");

  // ---------- B. trainers: create / read / update / delete ----------
  r = await A.call("POST", "/api/admin/trainers", { fullName: "ADT Trainer One", specialization: "Pilates" });
  const t1 = r.data.id;
  check("B01", "create trainer -> 201, id T-..., message", r.status === 201 && /^T-/.test(t1 || "") && !!r.data.message, `${r.status} ${t1}`);
  r = await A.call("GET", "/api/admin/trainers");
  const row = r.data.trainers.find(x => x.trainerId === t1);
  check("B02", "read: the new trainer is listed (active, 0 sessions)", row && row.isActive === true && row.sessionsTotal === 0 && row.fullName === "ADT Trainer One");
  const badBodies = [{}, { fullName: "", specialization: "X" }, { fullName: "A", specialization: "  " }, { fullName: "x".repeat(101), specialization: "X" },
                     { fullName: 5, specialization: "X" }, { fullName: ["a"], specialization: "X" }];
  bad = [];
  for (const body of badBodies) { const x = await A.call("POST", "/api/admin/trainers", body); if (x.status !== 400 || x.data.code !== "ADMIN_BAD_INPUT") bad.push(JSON.stringify(body).slice(0, 40) + "=" + x.status); }
  check("B03", "create trainer: 6 invalid bodies -> 400 ADMIN_BAD_INPUT", bad.length === 0, bad.join("; "));
  r = await A.call("PUT", `/api/admin/trainers/${t1}`, { fullName: "ADT Trainer One B", specialization: "Yoga", isActive: false });
  const after = (await q("SELECT full_name, specialization, is_active FROM trainers WHERE trainer_id=$1", [t1]))[0];
  check("B04", "update trainer -> 200 and saved in the database", r.status === 200 && after.full_name === "ADT Trainer One B" && after.specialization === "Yoga" && after.is_active === false, String(r.status));
  r = await A.call("PUT", `/api/admin/trainers/${t1}`, { fullName: "ADT Trainer One B", specialization: "Yoga" });
  check("B05", "update trainer: isActive missing -> 400", r.status === 400, String(r.status));
  r = await A.call("PUT", "/api/admin/trainers/T-NOPE", { fullName: "ADT X", specialization: "Y", isActive: true });
  check("B06", "update unknown trainer -> 404", r.status === 404 && r.data.code === "ADMIN_NOT_FOUND", String(r.status));
  r = await A.call("DELETE", `/api/admin/trainers/${t1}`);
  check("B07", "delete trainer without sessions -> 200 and the row is gone",
    r.status === 200 && (await q("SELECT count(*)::int AS n FROM trainers WHERE trainer_id=$1", [t1]))[0].n === 0, String(r.status));
  r = await A.call("DELETE", `/api/admin/trainers/${t1}`);
  check("B08", "delete the same trainer again -> 404", r.status === 404, String(r.status));
  r = await A.call("DELETE", "/api/admin/trainers/T-1';DROP TABLE trainers;--");
  check("B09", "a malicious id is refused (400) and the table still exists",
    r.status === 400 && (await q("SELECT count(*)::int AS n FROM trainers"))[0].n >= 0, String(r.status));

  // ---------- C. sessions ----------
  r = await A.call("POST", "/api/admin/trainers", { fullName: "ADT Trainer Two", specialization: "Boxing" });
  const t2 = r.data.id;
  const s1 = { trainerId: t2, start: local(today, 30, 10), end: local(today, 30, 11), location: "ADT Hall" };
  r = await A.call("POST", "/api/admin/sessions", s1);
  const sid = r.data.id;
  check("C01", "create session -> 201, id S-...", r.status === 201 && /^S-/.test(sid || ""), `${r.status} ${sid}`);
  const stored = (await q("SELECT to_char(start_time AT TIME ZONE 'Asia/Almaty','YYYY-MM-DD\"T\"HH24:MI') AS s, location FROM sessions WHERE session_id=$1", [sid]))[0];
  check("C02", "the stored start time equals the local Almaty time that was sent", stored?.s === s1.start && stored.location === "ADT Hall", stored?.s);
  r = await A.call("GET", "/api/admin/sessions");
  const srow = r.data.sessions.find(x => x.sessionId === sid);
  check("C03", "read: session listed with trainer name, local time, 0 bookings", srow && srow.trainerName === "ADT Trainer Two" && srow.startLocal === s1.start && srow.bookingsActive === 0);
  r = await A.call("POST", "/api/admin/sessions", { ...s1, start: local(today, 30, 10, 30), end: local(today, 30, 11, 30) });
  check("C04", "overlap with the same trainer -> 409 ADMIN_OVERLAP", r.status === 409 && r.data.code === "ADMIN_OVERLAP", `${r.status} ${r.data.code}`);
  r = await A.call("POST", "/api/admin/sessions", { ...s1, start: local(today, 30, 11), end: local(today, 30, 12) });
  check("C05", "adjacent session (starts when the other ends) -> 201", r.status === 201, String(r.status));
  r = await A.call("POST", "/api/admin/sessions", { ...s1, start: local(today, 31, 12), end: local(today, 31, 11) });
  check("C06", "end before start -> 400 ADMIN_BAD_RANGE", r.status === 400 && r.data.code === "ADMIN_BAD_RANGE", `${r.status} ${r.data.code}`);
  r = await A.call("POST", "/api/admin/sessions", { ...s1, start: local(today, -1, 10), end: local(today, -1, 11) });
  check("C07", "start in the past -> 400 ADMIN_IN_PAST", r.status === 400 && r.data.code === "ADMIN_IN_PAST", `${r.status} ${r.data.code}`);
  r = await A.call("POST", "/api/admin/sessions", { ...s1, trainerId: "T-NOPE", start: local(today, 32, 10), end: local(today, 32, 11) });
  check("C08", "unknown trainer -> 404", r.status === 404 && r.data.code === "ADMIN_TRAINER_NOT_FOUND", `${r.status} ${r.data.code}`);
  const badSess = [{ ...s1, start: "2026-13-01T10:00" }, { ...s1, start: "tomorrow" }, { ...s1, end: "2026-12-31" }, { ...s1, location: "" },
                   { ...s1, trainerId: "T 1" }, { ...s1, location: "x".repeat(101) }, { ...s1, start: undefined }];
  bad = [];
  for (const body of badSess) { const x = await A.call("POST", "/api/admin/sessions", body); if (x.status !== 400 || x.data.code !== "ADMIN_BAD_INPUT") bad.push(`${x.status}`); }
  check("C09", "create session: 7 invalid bodies (bad date, format, empty, long, bad id) -> 400", bad.length === 0, bad.join(","));
  r = await A.call("PUT", `/api/admin/sessions/${sid}`, { ...s1, start: local(today, 33, 15), end: local(today, 33, 16), location: "ADT Hall 2" });
  const upd = (await q("SELECT to_char(start_time AT TIME ZONE 'Asia/Almaty','YYYY-MM-DD\"T\"HH24:MI') AS s, location FROM sessions WHERE session_id=$1", [sid]))[0];
  check("C10", "update session -> 200 and saved", r.status === 200 && upd.s === local(today, 33, 15) && upd.location === "ADT Hall 2", String(r.status));

  // ---------- D. history is protected ----------
  r = await M.call("POST", "/api/bookings", { sessionId: sid });
  const bookingId = r.data.booking?.booking_id;
  check("D01", "a member books the session created by the admin -> 201", r.status === 201, `${r.status} ${r.data.error || ""}`);
  r = await A.call("PUT", `/api/admin/sessions/${sid}`, { ...s1, start: local(today, 34, 10), end: local(today, 34, 11) });
  check("D02", "update a booked session -> 409 ADMIN_HAS_BOOKINGS", r.status === 409 && r.data.code === "ADMIN_HAS_BOOKINGS", `${r.status} ${r.data.code}`);
  r = await A.call("DELETE", `/api/admin/sessions/${sid}`);
  check("D03", "delete a booked session -> 409 and the row stays", r.status === 409 && (await q("SELECT count(*)::int AS n FROM sessions WHERE session_id=$1", [sid]))[0].n === 1, String(r.status));
  r = await A.call("DELETE", `/api/admin/trainers/${t2}`);
  check("D04", "delete a trainer who has sessions -> 409 ADMIN_HAS_SESSIONS", r.status === 409 && r.data.code === "ADMIN_HAS_SESSIONS", `${r.status} ${r.data.code}`);
  r = await M.call("POST", `/api/bookings/${bookingId}/cancel`, {});
  r = await A.call("DELETE", `/api/admin/sessions/${sid}`);
  check("D05", "even after cancelling the booking the session is kept (history) -> 409", r.status === 409, String(r.status));
  r = await A.call("GET", "/api/admin/sessions");
  const sr = r.data.sessions.find(x => x.sessionId === sid);
  check("D06", "the admin list shows 0 active and 1 total booking", sr.bookingsActive === 0 && sr.bookingsTotal === 1, `${sr.bookingsActive}/${sr.bookingsTotal}`);
  const other = (await A.call("GET", "/api/admin/sessions")).data.sessions.find(x => x.trainerId === t2 && x.sessionId !== sid);
  r = await A.call("DELETE", `/api/admin/sessions/${other.sessionId}`);
  check("D07", "delete a session without bookings -> 200", r.status === 200, String(r.status));

  // ---------- E. effect on the member side ----------
  r = await M.call("GET", "/api/sessions");
  check("E01", "the new session is visible to the member in /api/sessions", r.data.sessions?.some(x => x.session_id === sid));
  await A.call("PUT", `/api/admin/trainers/${t2}`, { fullName: "ADT Trainer Two", specialization: "Boxing", isActive: false });
  r = await M.call("GET", "/api/sessions");
  check("E02", "after the trainer is deactivated his sessions disappear from the member list", !r.data.sessions?.some(x => x.session_id === sid));
  r = await A.call("POST", "/api/admin/sessions", { ...s1, start: local(today, 40, 10), end: local(today, 40, 11) });
  check("E03", "a session cannot be created for an inactive trainer -> 409", r.status === 409 && r.data.code === "ADMIN_TRAINER_INACTIVE", `${r.status} ${r.data.code}`);

  // ---------- F. languages ----------
  r = await admKk.call("POST", "/api/admin/trainers", {});
  const kk = r.data.error || "";
  r = await admEn.call("POST", "/api/admin/trainers", {});
  const en = r.data.error || "";
  r = await A.call("POST", "/api/admin/trainers", {});
  const ru = r.data.error || "";
  check("F01", "error text in kk / ru / en differs and is translated", kk !== ru && ru !== en && /[ӘәҚқҢңӨөҰұ]/.test(kk) && /[А-Яа-я]/.test(ru) && /[A-Za-z]/.test(en) && !/[А-Яа-я]/.test(en), `${kk} | ${ru} | ${en}`);

  // ---------- G. database level ----------
  if (process.env.GYM_APP_PASSWORD) {
    const app = new Client({ connectionString: ADMIN.replace(/\/\/[^@]*@/, "//gym_app:" + encodeURIComponent(process.env.GYM_APP_PASSWORD) + "@") });
    await app.connect();
    for (const [id, sql] of [["G01", "INSERT INTO trainers (trainer_id, full_name, specialization) VALUES ('T-ADTX','ADT Direct','X')"],
                             ["G02", "DELETE FROM trainers"], ["G03", "UPDATE sessions SET location = 'ADT Hall hacked'"], ["G04", "DELETE FROM sessions"]]) {
      let code = null; try { await app.query(sql); } catch (x) { code = x.code; }
      check(id, `gym_app cannot run directly: ${sql.slice(0, 40)} (42501)`, code === "42501", code);
    }
    const uidRec = (await q("SELECT user_id FROM app_users WHERE username='adt_rec'"))[0].user_id;
    let code = null; try { await app.query("SELECT * FROM app_admin_trainers($1)", [uidRec]); } catch (x) { code = x.code; }
    check("G05", "the database refuses even a direct call with a Reception user id (42501)", code === "42501", code);
    await app.end();
  }

  await cleanup();
  await db.end();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error("Test run crashed:", e); process.exit(2); });
