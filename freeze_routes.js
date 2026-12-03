// freeze_routes.js (Ruslan). Membership freeze. Mounted in server.js as:
//   app.use("/api", freezeRoutes(pool, { message, requireRole, handleDbError }));
// All rules run inside PostgreSQL (app_membership_freeze, see database/migrations/06_membership_freeze.sql).
// Dates are plain calendar dates "YYYY-MM-DD" in Asia/Almaty. The server does not move the membership date itself.
//
// GET  /api/membership                  Member -> { membership:{status,expiry,today,state}, freeze:{current|upcoming}|null, freezes:[...] }
//        state: "active" | "frozen" | "expired" | "inactive" (status is not Active)
// POST /api/membership/freeze/preview   Member {startDate,endDate} -> 200 FREEZE_PREVIEW {freeze:{...}} | 4xx FREEZE_*
// POST /api/membership/freeze           Member {startDate,endDate} -> 201 FREEZE_OK {freeze:{...}} | 4xx/409 FREEZE_*
//        freeze: { freezeId, startDate, endDate, days, oldExpiry, newExpiry }
//        409 FREEZE_HAS_BOOKINGS also returns { conflicts:[{booking_id,session_id,start_time,end_time}] }
const express = require("express");

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function validDate(s) {
  if (typeof s !== "string" || !DATE_RE.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
const DAY = "YYYY-MM-DD";

function freezeRoutes(pool, { message, requireRole, handleDbError }) {
  const router = express.Router();
  const fail = (req, res, http, code, key, extra = {}) => res.status(http).json({ error: message(req, key), code, ...extra });

  router.get("/membership", requireRole("Member"), async (req, res) => {
    try {
      const memberId = req.session.user.memberId;
      const m = await pool.query(`
        SELECT membership_status AS status, to_char(membership_expiry, '${DAY}') AS expiry,
               to_char((now() AT TIME ZONE 'Asia/Almaty')::date, '${DAY}') AS today
        FROM public.members WHERE member_id = $1`, [memberId]);
      if (!m.rowCount) return fail(req, res, 404, "FREEZE_NOT_FOUND", "freezeNotFound");
      const f = await pool.query(`
        SELECT freeze_id, to_char(start_date, '${DAY}') AS start_date, to_char(end_date, '${DAY}') AS end_date,
               frozen_days, to_char(old_expiry, '${DAY}') AS old_expiry, to_char(new_expiry, '${DAY}') AS new_expiry,
               created_at,
               CASE WHEN (now() AT TIME ZONE 'Asia/Almaty')::date BETWEEN start_date AND end_date THEN 'current'
                    WHEN start_date > (now() AT TIME ZONE 'Asia/Almaty')::date THEN 'upcoming'
                    ELSE 'past' END AS phase
        FROM public.membership_freezes WHERE member_id = $1
        ORDER BY start_date DESC LIMIT 20`, [memberId]);
      const { status, expiry, today } = m.rows[0];
      const rows = f.rows.map(r => ({ freezeId: r.freeze_id, startDate: r.start_date, endDate: r.end_date, days: r.frozen_days,
                                      oldExpiry: r.old_expiry, newExpiry: r.new_expiry, createdAt: r.created_at, phase: r.phase }));
      const current = rows.find(r => r.phase === "current");
      const upcoming = rows.filter(r => r.phase === "upcoming").sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
      const state = status !== "Active" ? "inactive" : expiry < today ? "expired" : current ? "frozen" : "active";
      res.json({
        membership: { status, expiry, today, state },
        freeze: current ? { ...current } : upcoming ? { ...upcoming } : null,
        freezes: rows
      });
    } catch (err) { handleDbError(res, err, 503); }
  });

  async function run(req, res, apply) {
    const { startDate, endDate } = req.body || {};
    if (!validDate(startDate) || !validDate(endDate)) return fail(req, res, 400, "FREEZE_BAD_RANGE", "freezeBadRange");
    try {
      const r = await pool.query(`
        SELECT status, freeze_id, frozen_days, conflicts,
               to_char(old_expiry, '${DAY}') AS old_expiry, to_char(new_expiry, '${DAY}') AS new_expiry
        FROM app_membership_freeze($1, $2::date, $3::date, $4)`,
        [req.session.user.memberId, startDate, endDate, apply]);
      const row = r.rows[0];
      const freeze = { freezeId: row.freeze_id, startDate, endDate, days: row.frozen_days, oldExpiry: row.old_expiry, newExpiry: row.new_expiry };
      const withDate = (key) => message(req, key).replace("{date}", freeze.newExpiry || "");
      switch (row.status) {
        case "ok":      return res.status(201).json({ ok: true, code: "FREEZE_OK", freeze, message: withDate("freezeDone") });
        case "preview": return res.json({ ok: true, code: "FREEZE_PREVIEW", freeze, message: withDate("freezePreviewOk") });
        case "exists":  return fail(req, res, 409, "FREEZE_EXISTS", "freezeExists", { freeze });
        case "overlap": return fail(req, res, 409, "FREEZE_OVERLAP", "freezeOverlap");
        case "has_bookings": return fail(req, res, 409, "FREEZE_HAS_BOOKINGS", "freezeHasBookings", { conflicts: row.conflicts || [] });
        case "not_active": return fail(req, res, 409, "FREEZE_NOT_ACTIVE", "freezeNotActive");
        case "expired": return fail(req, res, 409, "FREEZE_EXPIRED", "freezeExpired");
        case "bad_range": return fail(req, res, 400, "FREEZE_BAD_RANGE", "freezeBadRange");
        case "in_past": return fail(req, res, 400, "FREEZE_IN_PAST", "freezeInPast");
        case "beyond_expiry": return fail(req, res, 400, "FREEZE_BEYOND_EXPIRY", "freezeBeyondExpiry");
        case "not_found": return fail(req, res, 404, "FREEZE_NOT_FOUND", "freezeNotFound");
        default: return fail(req, res, 500, "SERVER_ERROR", "internal");
      }
    } catch (err) { handleDbError(res, err, 503); }
  }

  router.post("/membership/freeze/preview", requireRole("Member"), (req, res) => run(req, res, false));
  router.post("/membership/freeze", requireRole("Member"), (req, res) => run(req, res, true));

  return router;
}

module.exports = { freezeRoutes };
