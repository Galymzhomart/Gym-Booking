// tests/trainer_absence_e2e.js (Ruslan). End-to-end check of "Trainer did not come" + replacement against a RUNNING server.
// Run on a TEST copy of the database only: it creates fixture rows (trainers T-TA1/T-TA2, sessions S-TA*) and removes them at the start of the next run.
//
//   set BASE_URL=http://localhost:3000
//   set ADMIN_DATABASE_URL=postgres://postgres:PASSWORD@localhost:5432/gym_booking_integration
//   set TEST_PASSWORD=Member#Demo1      (password of ayan, dana and reception1 on your copy)
//   node tests/trainer_absence_e2e.js
//
// The admin connection is used only to build fixtures (move a session into the past) and to read the 2FA key for the code.
const crypto = require("crypto");
const { Client } = require("pg");

const BASE = process.env.BASE_URL || "http://localhost:3000";
const ADMIN = process.env.ADMIN_DATABASE_URL;
const PW = process.env.TEST_PASSWORD || "Member#Demo1";
const MEMBER = process.env.TEST_MEMBER || "ayan", OTHER = process.env.TEST_MEMBER2 || "dana", RECEPTION = process.env.TEST_RECEPTION || "reception1";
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

(async () => {
  const db = new Client({ connectionString: ADMIN }); await db.connect();
  const q = (sql, p) => db.query(sql, p).then(r => r.rows);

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
  const memberOf = async (u) => (await q("SELECT member_id FROM app_users WHERE username=$1", [u]))[0].member_id;
  const M1 = await memberOf(MEMBER), M2 = await memberOf(OTHER);

  // ---------- fixtures ----------
  await q("DELETE FROM trainer_absence_claims WHERE booking_id IN (SELECT booking_id FROM bookings WHERE session_id LIKE 'S-TA%') OR replacement_booking_id IN (SELECT booking_id FROM bookings WHERE session_id LIKE 'S-TA%')");
  await q("DELETE FROM bookings WHERE session_id LIKE 'S-TA%'");
  await q("DELETE FROM sessions WHERE session_id LIKE 'S-TA%'");
  await q("DELETE FROM trainers WHERE trainer_id LIKE 'T-TA%'");
  await q("UPDATE members SET membership_status='Active', membership_expiry=(current_date + 400) WHERE member_id = ANY($1)", [[M1, M2]]);
  await q("INSERT INTO trainers (trainer_id, full_name, specialization, is_active) VALUES ('T-TA1','Test Trainer One','Test',true),('T-TA2','Test Trainer Two','Test',true),('T-TA3','Test Trainer Three','Test',true)");
  const mk = (id, trainer, startMin, endMin) => q(
    "INSERT INTO sessions (session_id, trainer_id, start_time, end_time, location) VALUES ($1,$2, now() + ($3 || ' minutes')::interval, now() + ($4 || ' minutes')::interval, 'Test hall')",
    [id, trainer, String(startMin), String(endMin)]);
  // Bookings can only be created for future sessions, so every session is created in the future, booked, then moved.
  const FUT = 60 * 24 * 40;                       // 40 days ahead, far from real demo data
  const sess = { ongoing: "S-TA01", reject: "S-TA02", future: "S-TA04", other: "S-TA05", rep1: "S-TA10", rep2: "S-TA11", rep3: "S-TA12", noshow: "S-TA06" };
  let off = 0; const slot = () => (off += 2) * 60;        // distinct 1-hour slots
  for (const k of ["ongoing", "reject", "future", "other", "noshow"]) { const st = FUT + slot(); await mk(sess[k], k === "other" ? "T-TA3" : "T-TA1", st, st + 60); }   // 1-hour sessions, 2 hours apart
  await mk(sess.rep1, "T-TA2", FUT + 3000, FUT + 3060);
  await mk(sess.rep2, "T-TA2", FUT + 3200, FUT + 3260);
  await mk(sess.rep3, "T-TA2", 10, 70);           // starts in 10 minutes: overlaps the ongoing session that the trainer skipped

  const ayan = await login(MEMBER), dana = await login(OTHER), rec = await login(RECEPTION);
  const book = async (b, sid) => b.call("POST", "/api/bookings", { sessionId: sid });
  const bk = {};
  for (const k of ["ongoing", "reject", "future", "noshow"]) { const r = await book(ayan, sess[k]); bk[k] = r.data.booking?.booking_id; if (r.status !== 201) console.log("fixture booking failed", k, r.status, r.data); }
  const rOther = await book(dana, sess.other); bk.other = rOther.data.booking?.booking_id;
  // Move sessions into the past / present (no trigger on sessions).
  await q("UPDATE sessions SET start_time = now() - interval '30 minutes', end_time = now() + interval '30 minutes' WHERE session_id = $1", [sess.ongoing]);
  await q("UPDATE sessions SET start_time = now() - interval '3 hours', end_time = now() - interval '2 hours' WHERE session_id = $1", [sess.reject]);
  await q("UPDATE sessions SET start_time = now() - interval '27 hours', end_time = now() - interval '26 hours' WHERE session_id = $1", [sess.noshow]);
  await q("UPDATE sessions SET start_time = now() - interval '30 minutes', end_time = now() + interval '30 minutes' WHERE session_id = $1", [sess.other]);
  check("A01", "fixtures: 4 bookings of ayan and 1 of dana created", [bk.ongoing, bk.reject, bk.future, bk.noshow, bk.other].every(Boolean), JSON.stringify(bk));

  const list = async (b) => (await b.call("GET", "/api/bookings")).data.bookings;
  const find = (rows, id) => rows.find(x => x.booking_id === id);

  // ---------- B. the client reports ----------
  let rows = await list(ayan);
  check("B01", "future booking: no 'trainer did not come' button (can_report_absence=false)", find(rows, bk.future).can_report_absence === false);
  check("B02", "started booking: button is offered (can_report_absence=true)", find(rows, bk.ongoing).can_report_absence === true);
  let r = await ayan.call("POST", `/api/bookings/${bk.future}/trainer-absence`);
  check("B03", "report on a future booking -> 409 CLAIM_NOT_STARTED", r.status === 409 && r.data.code === "CLAIM_NOT_STARTED", r.data.error);
  r = await dana.call("POST", `/api/bookings/${bk.ongoing}/trainer-absence`);
  check("B04", "another client cannot report on my booking -> 404", r.status === 404 && r.data.code === "CLAIM_NOT_FOUND");
  r = await rec.call("POST", `/api/bookings/${bk.ongoing}/trainer-absence`);
  check("B05", "reception cannot use the client button -> 403", r.status === 403);
  r = await ayan.call("POST", `/api/bookings/${bk.noshow}/trainer-absence`);
  check("B06", "session ended more than 24 h ago -> 409 CLAIM_EXPIRED", r.status === 409 && r.data.code === "CLAIM_EXPIRED", r.data.error);

  r = await ayan.call("POST", `/api/bookings/${bk.ongoing}/trainer-absence`);
  check("B07", "report on a started booking -> 201 CLAIM_SENT", r.status === 201 && r.data.code === "CLAIM_SENT", r.data.message);
  r = await ayan.call("POST", `/api/bookings/${bk.ongoing}/trainer-absence`);
  check("B08", "second report on the same booking -> 409 CLAIM_EXISTS", r.status === 409 && r.data.code === "CLAIM_EXISTS");
  rows = await list(ayan);
  let row = find(rows, bk.ongoing);
  check("B09", "client sees claim_status=Pending, booking still Confirmed, no more report button", row.claim_status === "Pending" && row.status === "Confirmed" && row.can_report_absence === false);
  const kkb = new Browser("kk"); kkb.cookie = ayan.cookie;
  r = await kkb.call("POST", `/api/bookings/${bk.ongoing}/trainer-absence`);
  check("B10", "messages follow Accept-Language (kk)", r.status === 409 && /өтініш/i.test(r.data.error), r.data.error);

  // ---------- C. reception ----------
  const claims = (await rec.call("GET", "/api/claims")).data.claims;
  const claim = claims.find(c => c.booking_id === bk.ongoing);
  check("C01", "reception sees the claim: client, trainer, session, status Pending", claim && claim.status === "Pending" && claim.member_id === M1 && claim.trainer === "Test Trainer One", claim && `${claim.member_name} / ${claim.trainer}`);
  r = await ayan.call("GET", "/api/claims");
  check("C02", "client cannot read the claims list -> 403", r.status === 403);
  r = await ayan.call("POST", `/api/claims/${claim.claim_id}/review`, { decision: "confirm" });
  check("C03", "client cannot confirm own claim -> 403", r.status === 403);
  r = await rec.call("POST", `/api/bookings/${bk.ongoing}/attendance`, { status: "No-show" });
  check("C04", "while the claim is pending reception cannot mark No-show -> 409 CLAIM_PENDING", r.status === 409 && r.data.code === "CLAIM_PENDING", r.data.error);
  r = await rec.call("POST", `/api/claims/${claim.claim_id}/review`, { decision: "maybe" });
  check("C05", "unknown decision -> 400", r.status === 400 && r.data.code === "CLAIM_BAD_DECISION");
  r = await rec.call("POST", `/api/claims/abc/review`, { decision: "confirm" });
  check("C06", "non-numeric claim id -> 404", r.status === 404);

  const before = (await ayan.call("GET", "/api/progress")).data.progress;
  r = await rec.call("POST", `/api/claims/${claim.claim_id}/review`, { decision: "confirm" });
  check("C07", "reception confirms -> 200 CLAIM_CONFIRMED", r.status === 200 && r.data.code === "CLAIM_CONFIRMED", r.data.message);
  r = await rec.call("POST", `/api/claims/${claim.claim_id}/review`, { decision: "reject" });
  check("C08", "second decision on the same claim -> 409 CLAIM_ALREADY_REVIEWED", r.status === 409 && r.data.code === "CLAIM_ALREADY_REVIEWED");
  const dbBooking = (await q("SELECT status FROM bookings WHERE booking_id=$1", [bk.ongoing]))[0];
  check("C09", "history: booking status is 'Trainer-absent' (not No-show)", dbBooking.status === "Trainer-absent");
  const after = (await ayan.call("GET", "/api/progress")).data.progress;
  check("C10", "weekly progress is unchanged (not counted as a visit, not a miss)", before.attended === after.attended);
  r = await rec.call("POST", `/api/bookings/${bk.ongoing}/attendance`, { status: "No-show" });
  check("C11", "confirmed booking can no longer be marked No-show -> 404", r.status === 404);
  rows = await list(ayan); row = find(rows, bk.ongoing);
  check("C12", "client sees status Trainer-absent and the replacement button", row.status === "Trainer-absent" && row.can_choose_replacement === true && row.claim_status === "Confirmed");

  // ---------- D. replacement ----------
  const free = (await ayan.call("GET", "/api/sessions")).data.sessions.filter(s => s.slot_status === "free").map(s => s.session_id);
  check("D01", "replacement candidates are listed as free (incl. one that starts before the skipped session ends)", [sess.rep1, sess.rep2, sess.rep3].every(x => free.includes(x)), free.filter(x => x.startsWith("S-TA")).join(","));
  r = await dana.call("POST", `/api/claims/${claim.claim_id}/replacement`, { sessionId: sess.rep1 });
  check("D02", "another client cannot use my replacement -> 404", r.status === 404);
  r = await rec.call("POST", `/api/claims/${claim.claim_id}/replacement`, { sessionId: sess.rep1 });
  check("D03", "reception cannot book a replacement -> 403", r.status === 403);
  // somebody else takes rep1 first
  const taken = await book(dana, sess.rep1);
  check("D04", "(another client books S-TA10 first)", taken.status === 201);
  r = await ayan.call("POST", `/api/claims/${claim.claim_id}/replacement`, { sessionId: sess.rep1 });
  check("D05", "chosen place already taken -> readable error, nothing booked", r.status === 400 && /занято|забронировано/i.test(r.data.error), r.data.error);
  let c1 = (await q("SELECT status, replacement_booking_id FROM trainer_absence_claims WHERE claim_id=$1", [claim.claim_id]))[0];
  check("D06", "the right to replacement is NOT spent after the failure", c1.replacement_booking_id === null && c1.status === "Confirmed");
  r = await ayan.call("POST", `/api/claims/${claim.claim_id}/replacement`, { sessionId: sess.rep3 });
  check("D07", "client picks another session -> 201 REPLACEMENT_BOOKED", r.status === 201 && r.data.code === "REPLACEMENT_BOOKED" && !!r.data.booking?.booking_id, r.data.booking?.booking_id);
  const repId = r.data.booking?.booking_id;
  c1 = (await q("SELECT replacement_booking_id FROM trainer_absence_claims WHERE claim_id=$1", [claim.claim_id]))[0];
  check("D08", "claim is linked to the new booking", c1.replacement_booking_id === repId);
  r = await ayan.call("POST", `/api/claims/${claim.claim_id}/replacement`, { sessionId: sess.rep2 });
  check("D09", "one confirmed claim = one replacement -> 409 REPLACEMENT_USED", r.status === 409 && r.data.code === "REPLACEMENT_USED", r.data.error);
  const left = (await q("SELECT count(*)::int n FROM bookings WHERE member_id=$1 AND session_id=$2", [M1, sess.rep2]))[0].n;
  check("D10", "no second booking was created", left === 0);
  rows = await list(ayan);
  check("D11", "history keeps both: Trainer-absent original and Confirmed replacement",
    find(rows, bk.ongoing).status === "Trainer-absent" && find(rows, repId)?.status === "Confirmed" && find(rows, bk.ongoing).replacement_booking_id === repId && find(rows, bk.ongoing).can_choose_replacement === false);

  // ---------- E. rejection ----------
  r = await ayan.call("POST", `/api/bookings/${bk.reject}/trainer-absence`);
  check("E01", "second claim (ended session, within 24 h) -> 201", r.status === 201);
  const claim2 = (await rec.call("GET", "/api/claims")).data.claims.find(c => c.booking_id === bk.reject);
  r = await ayan.call("POST", `/api/claims/${claim2.claim_id}/replacement`, { sessionId: sess.rep2 });
  check("E02", "replacement before confirmation -> 409 REPLACEMENT_NOT_CONFIRMED", r.status === 409 && r.data.code === "REPLACEMENT_NOT_CONFIRMED", r.data.error);
  r = await rec.call("POST", `/api/claims/${claim2.claim_id}/review`, { decision: "reject" });
  check("E03", "reception rejects -> 200 CLAIM_REJECTED", r.status === 200 && r.data.code === "CLAIM_REJECTED");
  rows = await list(ayan); row = find(rows, bk.reject);
  check("E04", "after rejection the booking stays Confirmed, claim_status=Rejected, no replacement", row.status === "Confirmed" && row.claim_status === "Rejected" && row.can_choose_replacement === false);
  r = await ayan.call("POST", `/api/claims/${claim2.claim_id}/replacement`, { sessionId: sess.rep2 });
  check("E05", "replacement after rejection -> 409", r.status === 409);
  r = await rec.call("POST", `/api/bookings/${bk.reject}/attendance`, { status: "No-show" });
  check("E06", "after rejection reception can mark attendance as usual", r.status === 200 && r.data.booking.status === "No-show", r.data.error || r.data.booking?.status);

  // ---------- F. database level ----------
  const app = new Client({ connectionString: ADMIN.replace(/\/\/[^@]*@/, "//gym_app:" + (process.env.GYM_APP_PASSWORD || "") + "@") });
  if (process.env.GYM_APP_PASSWORD) {
    await app.connect();
    let code = null;
    try { await app.query("INSERT INTO trainer_absence_claims (booking_id, member_id) VALUES ($1,$2)", [bk.noshow, M1]); } catch (e) { code = e.code; }
    check("F01", "gym_app cannot INSERT into trainer_absence_claims directly (42501)", code === "42501", code);
    code = null;
    try { await app.query("UPDATE bookings SET status='Trainer-absent' WHERE booking_id=$1", [bk.noshow]); } catch (e) { code = e.message; }
    check("F02", "even with direct SQL, gym_app cannot set 'Trainer-absent' without a confirmed claim", /no confirmed trainer-absence claim/.test(String(code)), String(code).slice(0, 90));
    await app.end();
  }
  const priv = (await q("SELECT has_function_privilege('public','app_claim_create(text,text)','EXECUTE') a, has_function_privilege('public','app_claim_review(integer,bigint,text)','EXECUTE') b, has_function_privilege('public','app_claim_replace(text,bigint,text)','EXECUTE') c, has_table_privilege('public','trainer_absence_claims','SELECT') d"))[0];
  check("F03", "PUBLIC has no rights on the three functions and the claims table", !priv.a && !priv.b && !priv.c && !priv.d, JSON.stringify(priv));

  await db.end();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error("Test run crashed:", e); process.exit(2); });
