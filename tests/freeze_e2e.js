// tests/freeze_e2e.js (Ruslan). End-to-end check of the membership freeze against a RUNNING server.
// Run on a TEST copy of the database only: it creates fixture rows (members M-FZT*, users fzt_*, trainer T-FZT, sessions S-FZT*)
// and removes them at the start and at the end of every run.
//
//   set BASE_URL=http://localhost:3000
//   set ADMIN_DATABASE_URL=postgres://postgres:PASSWORD@localhost:5432/gym_booking_integration
//   set GYM_APP_PASSWORD=password_of_gym_app      (optional: enables the direct-SQL checks)
//   node tests/freeze_e2e.js
//
// The admin connection builds fixtures (users, 2FA keys, sessions) and reads the database after each step.
const crypto = require("crypto");
const { Client } = require("pg");

const BASE = process.env.BASE_URL || "http://localhost:3000";
const ADMIN = process.env.ADMIN_DATABASE_URL;
const PW = process.env.FREEZE_TEST_PASSWORD || "Fz!" + crypto.randomBytes(9).toString("hex");   // random test password, not stored anywhere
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
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (s, n) => { const d = new Date(s + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return iso(d); };

(async () => {
  const db = new Client({ connectionString: ADMIN }); await db.connect();
  const q = (sql, p) => db.query(sql, p).then(r => r.rows);
  const today = (await q("SELECT to_char((now() AT TIME ZONE 'Asia/Almaty')::date, 'YYYY-MM-DD') AS d"))[0].d;
  const D = (n) => addDays(today, n);

  async function cleanup() {
    await q("DELETE FROM membership_freezes WHERE member_id LIKE 'M-FZT%'");
    await q("DELETE FROM trainer_absence_claims WHERE member_id LIKE 'M-FZT%'");
    await q("DELETE FROM bookings WHERE member_id LIKE 'M-FZT%' OR session_id LIKE 'S-FZT%'");
    await q("DELETE FROM app_user_totp WHERE user_id IN (SELECT user_id FROM app_users WHERE username LIKE 'fzt\\_%')");
    await q("DELETE FROM app_sessions WHERE sess::text LIKE '%M-FZT%'").catch(() => {});
    await q("DELETE FROM app_password_resets WHERE user_id IN (SELECT user_id FROM app_users WHERE username LIKE 'fzt\\_%')").catch(() => {});
    await q("DELETE FROM app_users WHERE username LIKE 'fzt\\_%'");
    await q("DELETE FROM sessions WHERE session_id LIKE 'S-FZT%'");
    await q("DELETE FROM trainers WHERE trainer_id LIKE 'T-FZT%'");
    await q("DELETE FROM members WHERE member_id LIKE 'M-FZT%'");
  }
  await cleanup();

  // ---------- fixtures ----------
  const members = [
    ["M-FZT1", "fzt_a", "Active", 60], ["M-FZT2", "fzt_b", "Active", 60], ["M-FZT3", "fzt_c", "Suspended", 60],
    ["M-FZT4", "fzt_d", "Active", -2], ["M-FZT5", "fzt_e", "Active", 60], ["M-FZT6", "fzt_f", "Active", 15]
  ];
  for (const [id, user, status, plus] of members) {
    await q("INSERT INTO members (member_id, full_name, membership_status, membership_expiry) VALUES ($1,$2,$3,(now() AT TIME ZONE 'Asia/Almaty')::date + $4::int)", [id, "Freeze Test " + user, status, plus]);
    await q("INSERT INTO app_users (username, password_hash, role, member_id) VALUES ($1, crypt($2, gen_salt('bf')), 'Member', $3)", [user, PW, id]);
  }
  await q("INSERT INTO app_users (username, password_hash, role, member_id) VALUES ('fzt_rec', crypt($1, gen_salt('bf')), 'Reception', NULL)", [PW]);
  await q("INSERT INTO app_user_totp (user_id, secret) SELECT user_id, gen_random_bytes(20) FROM app_users WHERE username LIKE 'fzt\\_%'");
  await q("INSERT INTO trainers (trainer_id, full_name, specialization, is_active) VALUES ('T-FZT','Freeze Trainer','Test',true)");
  for (const n of [2, 9, 10, 11, 12, 13, 14, 19, 20, 21, 1, 3]) {
    await q(`INSERT INTO sessions (session_id, trainer_id, start_time, end_time, location)
             VALUES ($1,'T-FZT', make_timestamptz(extract(year FROM $2::date)::int, extract(month FROM $2::date)::int, extract(day FROM $2::date)::int, 10, 0, 0, 'Asia/Almaty'),
                                 make_timestamptz(extract(year FROM $2::date)::int, extract(month FROM $2::date)::int, extract(day FROM $2::date)::int, 11, 0, 0, 'Asia/Almaty'), 'Test hall')`,
      ["S-FZT" + String(n).padStart(2, "0"), D(n)]);
  }

  async function login(user, lang = "ru") {
    const b = new Browser(lang);
    const id = (await q("SELECT user_id FROM app_users WHERE username=$1", [user]))[0].user_id;
    const a = await b.call("POST", "/api/login", { username: user, password: PW });
    if (a.status !== 200) throw new Error(`login ${user}: ${a.status} ${JSON.stringify(a.data)}`);
    await q("UPDATE app_user_totp SET last_used_step=0, failed_attempts=0, locked_until=NULL WHERE user_id=$1", [id]);
    const secret = (await q("SELECT secret FROM app_user_totp WHERE user_id=$1", [id]))[0].secret;
    const c = await b.call("POST", "/api/login/2fa", { code: totp(secret, Math.floor(Date.now() / 30000)) });
    if (c.status !== 200) throw new Error(`2fa ${user}: ${c.status} ${JSON.stringify(c.data)}`);
    return b;
  }
  const expiryOf = async (m) => (await q("SELECT to_char(membership_expiry,'YYYY-MM-DD') AS e FROM members WHERE member_id=$1", [m]))[0].e;
  const freezeRows = async (m) => (await q("SELECT count(*)::int AS n FROM membership_freezes WHERE member_id=$1", [m]))[0].n;

  const a = await login("fzt_a"), b = await login("fzt_b"), c = await login("fzt_c"), d = await login("fzt_d"),
        e = await login("fzt_e"), f = await login("fzt_f"), rec = await login("fzt_rec");
  const anon = new Browser();
  const freezeOf = (br, s, en) => br.call("POST", "/api/membership/freeze", { startDate: s, endDate: en });
  const previewOf = (br, s, en) => br.call("POST", "/api/membership/freeze/preview", { startDate: s, endDate: en });

  // ---------- A. membership state ----------
  let r = await a.call("GET", "/api/membership");
  check("A01", "active member: state=active, expiry and today are plain dates, no freeze", r.status === 200 && r.data.membership.state === "active" && r.data.membership.expiry === D(60) && r.data.membership.today === today && r.data.freeze === null, JSON.stringify(r.data.membership));
  r = await c.call("GET", "/api/membership");
  check("A02", "suspended member (no active membership): state=inactive", r.data.membership?.state === "inactive", r.data.membership?.state);
  r = await d.call("GET", "/api/membership");
  check("A03", "membership term over: state=expired", r.data.membership?.state === "expired", r.data.membership?.state);
  r = await rec.call("GET", "/api/membership");
  check("A04", "reception has no membership -> 403", r.status === 403);
  r = await anon.call("GET", "/api/membership");
  check("A05", "not signed in -> 401", r.status === 401);
  r = await anon.call("POST", "/api/membership/freeze", { startDate: D(5), endDate: D(6) });
  check("A06", "freeze without sign-in -> 401", r.status === 401);
  r = await freezeOf(rec, D(5), D(6));
  check("A07", "reception cannot freeze -> 403", r.status === 403);

  // ---------- B. validation (rules 1 and 2) ----------
  r = await a.call("POST", "/api/membership/freeze", {});
  check("B01", "no dates -> 400 FREEZE_BAD_RANGE", r.status === 400 && r.data.code === "FREEZE_BAD_RANGE", r.data.error);
  r = await freezeOf(a, "2026-02-30", "2026-03-01");
  check("B02", "impossible calendar date -> 400 FREEZE_BAD_RANGE", r.status === 400 && r.data.code === "FREEZE_BAD_RANGE");
  r = await freezeOf(a, "10.12.2026", "12.12.2026");
  check("B03", "wrong date format -> 400 FREEZE_BAD_RANGE", r.status === 400 && r.data.code === "FREEZE_BAD_RANGE");
  r = await freezeOf(a, D(6), D(5));
  check("B04", "end before start -> 400 FREEZE_BAD_RANGE", r.status === 400 && r.data.code === "FREEZE_BAD_RANGE", r.data.error);
  r = await freezeOf(a, D(-1), D(2));
  check("B05", "start in the past -> 400 FREEZE_IN_PAST", r.status === 400 && r.data.code === "FREEZE_IN_PAST", r.data.error);
  r = await freezeOf(a, D(59), D(61));
  check("B06", "period ends after the membership end -> 400 FREEZE_BEYOND_EXPIRY", r.status === 400 && r.data.code === "FREEZE_BEYOND_EXPIRY", r.data.error);
  r = await freezeOf(c, D(5), D(6));
  check("B07", "no active membership -> 409 FREEZE_NOT_ACTIVE with a clear message", r.status === 409 && r.data.code === "FREEZE_NOT_ACTIVE" && /абонемент/i.test(r.data.error), r.data.error);
  r = await freezeOf(d, D(5), D(6));
  check("B08", "expired membership -> 409 FREEZE_EXPIRED", r.status === 409 && r.data.code === "FREEZE_EXPIRED", r.data.error);
  check("B09", "nothing was saved or extended by the refused requests", (await freezeRows("M-FZT1")) === 0 && (await expiryOf("M-FZT1")) === D(60));

  // ---------- C. preview and the main scenario (rule 5, 3 days) ----------
  r = await previewOf(a, D(10), D(12));
  check("C01", "preview: 3 days, new expiry = old + 3, nothing saved", r.status === 200 && r.data.code === "FREEZE_PREVIEW" && r.data.freeze.days === 3 && r.data.freeze.oldExpiry === D(60) && r.data.freeze.newExpiry === D(63) && (await freezeRows("M-FZT1")) === 0, JSON.stringify(r.data.freeze));
  r = await freezeOf(a, D(10), D(12));
  check("C02", "freeze 10-12 (3 days) -> 201 FREEZE_OK, new end date +3 days", r.status === 201 && r.data.code === "FREEZE_OK" && r.data.freeze.newExpiry === D(63) && /заморожен/i.test(r.data.message), r.data.message);
  check("C03", "database: one freeze row, members.membership_expiry moved by exactly 3 days", (await freezeRows("M-FZT1")) === 1 && (await expiryOf("M-FZT1")) === D(63));
  r = await a.call("GET", "/api/membership");
  check("C04", "GET shows the scheduled freeze with its dates and the new expiry", r.data.membership.expiry === D(63) && r.data.freeze?.phase === "upcoming" && r.data.freeze.startDate === D(10) && r.data.freeze.endDate === D(12) && r.data.freezes.length === 1, JSON.stringify(r.data.freeze));
  r = await freezeOf(a, D(10), D(12));
  check("C05", "repeated request for the same period -> 409 FREEZE_EXISTS, no extra days", r.status === 409 && r.data.code === "FREEZE_EXISTS" && (await expiryOf("M-FZT1")) === D(63) && (await freezeRows("M-FZT1")) === 1, r.data.error);
  r = await freezeOf(a, D(12), D(14));
  check("C06", "overlapping period (shares day 12) -> 409 FREEZE_OVERLAP, expiry unchanged", r.status === 409 && r.data.code === "FREEZE_OVERLAP" && (await expiryOf("M-FZT1")) === D(63), r.data.error);
  r = await freezeOf(a, D(8), D(10));
  check("C07", "overlapping period (shares day 10) -> 409 FREEZE_OVERLAP", r.status === 409 && r.data.code === "FREEZE_OVERLAP");

  // ---------- D. double click: two simultaneous identical requests ----------
  const [r1, r2] = await Promise.all([freezeOf(b, D(10), D(12)), freezeOf(b, D(10), D(12))]);
  const codes = [r1.status, r2.status].sort();
  check("D01", "two simultaneous identical requests -> exactly one 201 and one 409", codes[0] === 201 && codes[1] === 409, `${r1.status}/${r2.status} ${r1.data.code}/${r2.data.code}`);
  check("D02", "double click added the 3 days only once", (await expiryOf("M-FZT2")) === D(63) && (await freezeRows("M-FZT2")) === 1, await expiryOf("M-FZT2"));
  const [r3, r4] = await Promise.all([freezeOf(f, D(3), D(5)), freezeOf(f, D(4), D(6))]);
  const ok34 = [r3, r4].filter(x => x.status === 201).length;
  check("D03", "two simultaneous overlapping periods -> only one is saved", ok34 === 1 && (await freezeRows("M-FZT6")) === 1 && (await expiryOf("M-FZT6")) === D(18), `${r3.status}/${r4.status} expiry ${await expiryOf("M-FZT6")}`);
  await q("DELETE FROM membership_freezes WHERE member_id='M-FZT6'");
  await q("UPDATE members SET membership_expiry = (now() AT TIME ZONE 'Asia/Almaty')::date + 15 WHERE member_id='M-FZT6'");

  // ---------- E. booking and the frozen days (rule 4) ----------
  const book = (br, sid) => br.call("POST", "/api/bookings", { sessionId: sid });
  r = await book(a, "S-FZT10");
  check("E01", "booking on the first frozen day -> 400, message about the freeze", r.status === 400 && /заморожен/i.test(r.data.error), r.data.error);
  r = await book(a, "S-FZT11");
  check("E02", "booking inside the period -> 400", r.status === 400 && /заморожен/i.test(r.data.error));
  r = await book(a, "S-FZT12");
  check("E03", "booking on the last frozen day -> 400", r.status === 400 && /заморожен/i.test(r.data.error));
  const kk = new Browser("kk"); kk.cookie = a.cookie;
  r = await book(kk, "S-FZT11");
  check("E04", "the message follows Accept-Language (kk)", r.status === 400 && /қатырылған/i.test(r.data.error), r.data.error);
  const en = new Browser("en"); en.cookie = a.cookie;
  r = await book(en, "S-FZT11");
  check("E05", "the message follows Accept-Language (en)", r.status === 400 && /frozen/i.test(r.data.error), r.data.error);
  r = await a.call("GET", "/api/sessions");
  const st = (id) => r.data.sessions.find(s => s.session_id === id)?.slot_status;
  check("E06", "schedule: frozen days have slot_status=frozen, the day before and after are free", st("S-FZT10") === "frozen" && st("S-FZT11") === "frozen" && st("S-FZT12") === "frozen" && st("S-FZT09") === "free" && st("S-FZT13") === "free", [10, 11, 12, 9, 13].map(n => st("S-FZT" + String(n).padStart(2, "0"))).join(","));
  r = await book(a, "S-FZT09");
  check("E07", "booking the day before the freeze -> 201", r.status === 201, r.data.error);
  r = await book(a, "S-FZT13");
  check("E08", "booking the day after the freeze -> 201", r.status === 201, r.data.error);
  r = await book(a, "S-FZT14");
  check("E09", "a later day inside the term -> 201", r.status === 201, r.data.error);

  // ---------- F. active booking inside the period (rule 3) ----------
  r = await book(e, "S-FZT20");
  const bookingId = r.data.booking?.booking_id;
  r = await freezeOf(e, D(19), D(21));
  check("F01", "active booking inside the period -> 409 FREEZE_HAS_BOOKINGS with the booking listed", r.status === 409 && r.data.code === "FREEZE_HAS_BOOKINGS" && r.data.conflicts?.length === 1 && r.data.conflicts[0].booking_id === bookingId, JSON.stringify(r.data.conflicts));
  r = await e.call("GET", "/api/bookings");
  check("F02", "the booking is NOT cancelled automatically", r.data.bookings.find(x => x.booking_id === bookingId)?.status === "Confirmed" && (await freezeRows("M-FZT5")) === 0 && (await expiryOf("M-FZT5")) === D(60));
  r = await e.call("POST", `/api/bookings/${bookingId}/cancel`, {});
  check("F03", "the client cancels the booking himself", r.status === 200, r.data.error);
  r = await freezeOf(e, D(19), D(21));
  check("F04", "after the cancellation the same period can be frozen", r.status === 201 && r.data.freeze.days === 3 && (await expiryOf("M-FZT5")) === D(63), r.data.error);

  // ---------- G. a freeze that is running now, and after it ends (rule 6) ----------
  r = await freezeOf(f, today, D(1));
  check("G01", "a freeze that starts today is accepted", r.status === 201 && r.data.freeze.days === 2, r.data.error);
  r = await f.call("GET", "/api/membership");
  check("G02", "GET: state=frozen, phase=current, period dates returned", r.data.membership.state === "frozen" && r.data.freeze?.phase === "current" && r.data.freeze.startDate === today && r.data.freeze.endDate === D(1), JSON.stringify(r.data.membership));
  r = await book(f, "S-FZT01");
  check("G03", "while frozen, booking tomorrow -> 400", r.status === 400 && /заморожен/i.test(r.data.error), r.data.error);
  await q("UPDATE membership_freezes SET start_date = start_date - 5, end_date = end_date - 5, old_expiry = old_expiry, new_expiry = new_expiry WHERE member_id = 'M-FZT6'");
  r = await f.call("GET", "/api/membership");
  check("G04", "after the period ended: state=active again, no current or scheduled freeze", r.data.membership.state === "active" && r.data.freeze === null, r.data.membership.state);
  r = await book(f, "S-FZT01");
  check("G05", "after the period ended the usual rules apply: booking -> 201", r.status === 201, r.data.error);

  // ---------- H. database level ----------
  const priv = (await q("SELECT has_function_privilege('public','app_membership_freeze(text,date,date,boolean)','EXECUTE') AS fn, has_table_privilege('public','membership_freezes','SELECT') AS tb"))[0];
  check("H01", "PUBLIC has no rights on app_membership_freeze() and membership_freezes", !priv.fn && !priv.tb, JSON.stringify(priv));
  if (process.env.GYM_APP_PASSWORD) {
    const app = new Client({ connectionString: ADMIN.replace(/\/\/[^@]*@/, "//gym_app:" + encodeURIComponent(process.env.GYM_APP_PASSWORD) + "@") });
    await app.connect();
    let code = null;
    try { await app.query("INSERT INTO membership_freezes (member_id, start_date, end_date, frozen_days, old_expiry, new_expiry) VALUES ('M-FZT3', current_date+1, current_date+1, 1, current_date, current_date+1)"); } catch (x) { code = x.code; }
    check("H02", "gym_app cannot INSERT into membership_freezes directly (42501)", code === "42501", code);
    code = null;
    try { await app.query("UPDATE members SET membership_expiry = membership_expiry + 100 WHERE member_id = 'M-FZT3'"); } catch (x) { code = x.code; }
    check("H03", "gym_app cannot move membership_expiry directly (42501)", code === "42501", code);
    await app.end();
  }

  await cleanup();
  await db.end();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error("Test run crashed:", e); process.exit(2); });
