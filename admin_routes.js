// admin_routes.js (Ruslan). Admin panel: CRUD of trainers and sessions. Mounted in server.js as:
//   app.use("/api", adminRoutes(pool, { message, requireRole, handleDbError }));
// Two layers of protection:
//   1. requireRole("Admin") on every route (401 without a session, 403 for Member / Reception).
//   2. Every database function (app_admin_*) checks again that the user is an active Admin.
// The browser never sends a user id: it comes from the session. All rules run in PostgreSQL
// (database/migrations/09_admin_panel.sql); this file validates the format and maps a status to HTTP + text.
//
// GET    /api/admin/trainers                 -> { trainers: [...] }
// POST   /api/admin/trainers                 {fullName, specialization}                   -> 201 { id }
// PUT    /api/admin/trainers/:id             {fullName, specialization, isActive}         -> 200
// DELETE /api/admin/trainers/:id                                                          -> 200 | 409 ADMIN_HAS_SESSIONS
// GET    /api/admin/sessions                 -> { sessions: [...] }
// POST   /api/admin/sessions                 {trainerId, start, end, location}            -> 201 { id }
// PUT    /api/admin/sessions/:id             {trainerId, start, end, location}            -> 200
// DELETE /api/admin/sessions/:id                                                          -> 200 | 409 ADMIN_HAS_BOOKINGS
// start / end: local Asia/Almaty time "YYYY-MM-DDTHH:mm" (value of <input type="datetime-local">).
const express = require("express");

const LOCAL_DT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const ID_RE = /^[A-Za-z0-9_-]{1,20}$/;
const text = (v) => (typeof v === "string" ? v.trim() : "");

function validLocalDateTime(s) {
  if (typeof s !== "string" || !LOCAL_DT_RE.test(s)) return false;
  const d = new Date(s + ":00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 16) === s;
}

function adminRoutes(pool, { message, requireRole, handleDbError }) {
  const router = express.Router();
  const admin = requireRole("Admin");
  const fail = (req, res, http, code, key) => res.status(http).json({ error: message(req, key), code });

  // status of an app_admin_* function -> [http, code, message key]
  const FAILURES = {
    forbidden:         [403, "FORBIDDEN", "forbidden"],
    bad_input:         [400, "ADMIN_BAD_INPUT", "adminBadInput"],
    not_found:         [404, "ADMIN_NOT_FOUND", "adminNotFound"],
    trainer_not_found: [404, "ADMIN_TRAINER_NOT_FOUND", "adminTrainerNotFound"],
    trainer_inactive:  [409, "ADMIN_TRAINER_INACTIVE", "adminTrainerInactive"],
    bad_range:         [400, "ADMIN_BAD_RANGE", "adminBadRange"],
    in_past:           [400, "ADMIN_IN_PAST", "adminInPast"],
    has_sessions:      [409, "ADMIN_HAS_SESSIONS", "adminHasSessions"],
    has_bookings:      [409, "ADMIN_HAS_BOOKINGS", "adminHasBookings"],
    overlap:           [409, "ADMIN_OVERLAP", "adminOverlap"]
  };
  // Returns true when the status was an error and the answer has been sent.
  function answerFailure(req, res, status) {
    if (status === "ok") return false;
    const f = FAILURES[status] || [500, "SERVER_ERROR", "internal"];
    fail(req, res, f[0], f[1], f[2]);
    return true;
  }
  const uid = (req) => req.session.user.userId;

  // ---- trainers ----------------------------------------------------------------------------------------------
  router.get("/admin/trainers", admin, async (req, res) => {
    try {
      const r = await pool.query("SELECT * FROM app_admin_trainers($1)", [uid(req)]);
      res.json({ trainers: r.rows.map(t => ({
        trainerId: t.trainer_id, fullName: t.full_name, specialization: t.specialization, isActive: t.is_active,
        sessionsTotal: Number(t.sessions_total), sessionsUpcoming: Number(t.sessions_upcoming)
      })) });
    } catch (err) { handleDbError(res, err, 503); }
  });

  router.post("/admin/trainers", admin, async (req, res) => {
    const fullName = text(req.body?.fullName), specialization = text(req.body?.specialization);
    if (!fullName || !specialization || fullName.length > 100 || specialization.length > 100) return fail(req, res, 400, "ADMIN_BAD_INPUT", "adminBadInput");
    try {
      const r = await pool.query("SELECT * FROM app_admin_trainer_create($1, $2, $3)", [uid(req), fullName, specialization]);
      if (answerFailure(req, res, r.rows[0].status)) return;
      res.status(201).json({ ok: true, code: "ADMIN_TRAINER_CREATED", id: r.rows[0].entity_id, message: message(req, "adminTrainerCreated") });
    } catch (err) { handleDbError(res, err, 503); }
  });

  router.put("/admin/trainers/:id", admin, async (req, res) => {
    const id = String(req.params.id || "");
    const fullName = text(req.body?.fullName), specialization = text(req.body?.specialization);
    if (!ID_RE.test(id) || !fullName || !specialization || fullName.length > 100 || specialization.length > 100
        || typeof req.body?.isActive !== "boolean") return fail(req, res, 400, "ADMIN_BAD_INPUT", "adminBadInput");
    try {
      const r = await pool.query("SELECT app_admin_trainer_update($1, $2, $3, $4, $5) AS status",
        [uid(req), id, fullName, specialization, req.body.isActive]);
      if (answerFailure(req, res, r.rows[0].status)) return;
      res.json({ ok: true, code: "ADMIN_TRAINER_UPDATED", message: message(req, "adminTrainerUpdated") });
    } catch (err) { handleDbError(res, err, 503); }
  });

  router.delete("/admin/trainers/:id", admin, async (req, res) => {
    const id = String(req.params.id || "");
    if (!ID_RE.test(id)) return fail(req, res, 400, "ADMIN_BAD_INPUT", "adminBadInput");
    try {
      const r = await pool.query("SELECT app_admin_trainer_delete($1, $2) AS status", [uid(req), id]);
      if (answerFailure(req, res, r.rows[0].status)) return;
      res.json({ ok: true, code: "ADMIN_TRAINER_DELETED", message: message(req, "adminTrainerDeleted") });
    } catch (err) { handleDbError(res, err, 503); }
  });

  // ---- sessions ----------------------------------------------------------------------------------------------
  router.get("/admin/sessions", admin, async (req, res) => {
    try {
      const r = await pool.query("SELECT * FROM app_admin_sessions($1)", [uid(req)]);
      res.json({ sessions: r.rows.map(s => ({
        sessionId: s.session_id, trainerId: s.trainer_id, trainerName: s.trainer_name,
        startTime: s.start_time, endTime: s.end_time, startLocal: s.start_local, endLocal: s.end_local,
        location: s.location, bookingsActive: Number(s.bookings_active), bookingsTotal: Number(s.bookings_total)
      })) });
    } catch (err) { handleDbError(res, err, 503); }
  });

  function readSession(body) {
    const trainerId = text(body?.trainerId), start = text(body?.start), end = text(body?.end), location = text(body?.location);
    if (!ID_RE.test(trainerId) || !validLocalDateTime(start) || !validLocalDateTime(end) || !location || location.length > 100) return null;
    return { trainerId, start, end, location };
  }

  router.post("/admin/sessions", admin, async (req, res) => {
    const s = readSession(req.body);
    if (!s) return fail(req, res, 400, "ADMIN_BAD_INPUT", "adminBadInput");
    try {
      const r = await pool.query("SELECT * FROM app_admin_session_create($1, $2, $3::timestamp, $4::timestamp, $5)",
        [uid(req), s.trainerId, s.start, s.end, s.location]);
      if (answerFailure(req, res, r.rows[0].status)) return;
      res.status(201).json({ ok: true, code: "ADMIN_SESSION_CREATED", id: r.rows[0].entity_id, message: message(req, "adminSessionCreated") });
    } catch (err) { handleDbError(res, err, 503); }
  });

  router.put("/admin/sessions/:id", admin, async (req, res) => {
    const id = String(req.params.id || "");
    const s = readSession(req.body);
    if (!ID_RE.test(id) || !s) return fail(req, res, 400, "ADMIN_BAD_INPUT", "adminBadInput");
    try {
      const r = await pool.query("SELECT app_admin_session_update($1, $2, $3, $4::timestamp, $5::timestamp, $6) AS status",
        [uid(req), id, s.trainerId, s.start, s.end, s.location]);
      if (answerFailure(req, res, r.rows[0].status)) return;
      res.json({ ok: true, code: "ADMIN_SESSION_UPDATED", message: message(req, "adminSessionUpdated") });
    } catch (err) { handleDbError(res, err, 503); }
  });

  router.delete("/admin/sessions/:id", admin, async (req, res) => {
    const id = String(req.params.id || "");
    if (!ID_RE.test(id)) return fail(req, res, 400, "ADMIN_BAD_INPUT", "adminBadInput");
    try {
      const r = await pool.query("SELECT app_admin_session_delete($1, $2) AS status", [uid(req), id]);
      if (answerFailure(req, res, r.rows[0].status)) return;
      res.json({ ok: true, code: "ADMIN_SESSION_DELETED", message: message(req, "adminSessionDeleted") });
    } catch (err) { handleDbError(res, err, 503); }
  });

  return router;
}

module.exports = { adminRoutes };
