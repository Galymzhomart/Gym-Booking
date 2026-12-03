// claim_routes.js (Ruslan). "Trainer did not come" scenario. Mounted in server.js as:
//   app.use("/api", claimRoutes(pool, { message, requireRole, handleDbError }));
// All rules run inside PostgreSQL (app_claim_* functions, see database/migrations/05_trainer_absence.sql).
//
// POST /api/bookings/:id/trainer-absence   Member     -> 201 CLAIM_SENT | 404 | 409 CLAIM_*
// GET  /api/claims                         Reception  -> { claims: [...] } pending first
// POST /api/claims/:id/review              Reception  {decision:"confirm"|"reject"} -> 200 CLAIM_CONFIRMED | CLAIM_REJECTED | 404 | 409
// POST /api/claims/:id/replacement         Member     {sessionId} -> 201 REPLACEMENT_BOOKED | 409 REPLACEMENT_USED | booking-rule error (400)
const express = require("express");

const ID_RE = /^\d{1,15}$/;

function claimRoutes(pool, { message, requireRole, handleDbError }) {
  const router = express.Router();
  const answer = (req, res, status, code, key) => res.status(status).json({ error: message(req, key), code });

  router.post("/bookings/:id/trainer-absence", requireRole("Member"), async (req, res) => {
    const bookingId = String(req.params.id || "").slice(0, 20);
    try {
      const r = await pool.query("SELECT app_claim_create($1, $2) AS result", [req.session.user.memberId, bookingId]);
      switch (r.rows[0].result) {
        case "ok": return res.status(201).json({ ok: true, code: "CLAIM_SENT", message: message(req, "claimSent") });
        case "not_found": return answer(req, res, 404, "CLAIM_NOT_FOUND", "claimNotFound");
        case "not_confirmed": return answer(req, res, 409, "CLAIM_NOT_CONFIRMED", "claimNotConfirmed");
        case "not_started": return answer(req, res, 409, "CLAIM_NOT_STARTED", "claimNotStarted");
        case "expired": return answer(req, res, 409, "CLAIM_EXPIRED", "claimExpired");
        case "exists": return answer(req, res, 409, "CLAIM_EXISTS", "claimExists");
        default: return answer(req, res, 500, "SERVER_ERROR", "internal");
      }
    } catch (err) { handleDbError(res, err, 503); }
  });

  router.get("/claims", requireRole("Reception"), async (req, res) => {
    try {
      const r = await pool.query(`
        SELECT c.claim_id, c.booking_id, c.status, c.created_at, c.reviewed_at,
               c.replacement_booking_id, m.member_id, m.full_name AS member_name,
               t.full_name AS trainer, s.start_time, s.end_time,
               public.tr('location', s.location, $1) AS location
        FROM public.trainer_absence_claims c
        JOIN public.members m ON m.member_id = c.member_id
        JOIN public.bookings b ON b.booking_id = c.booking_id
        JOIN public.sessions s ON s.session_id = b.session_id
        JOIN public.trainers t ON t.trainer_id = s.trainer_id
        ORDER BY (c.status = 'Pending') DESC, c.created_at DESC
        LIMIT 200`, [req.lang]);
      res.json({ claims: r.rows });
    } catch (err) { handleDbError(res, err, 503); }
  });

  router.post("/claims/:id/review", requireRole("Reception"), async (req, res) => {
    if (!ID_RE.test(String(req.params.id))) return answer(req, res, 404, "CLAIM_NOT_FOUND", "claimNotFound");
    try {
      const r = await pool.query("SELECT app_claim_review($1, $2, $3) AS result",
        [req.session.user.userId, req.params.id, String(req.body?.decision ?? "")]);
      switch (r.rows[0].result) {
        case "confirmed": return res.json({ ok: true, code: "CLAIM_CONFIRMED", message: message(req, "claimConfirmedMsg") });
        case "rejected": return res.json({ ok: true, code: "CLAIM_REJECTED", message: message(req, "claimRejectedMsg") });
        case "not_found": return answer(req, res, 404, "CLAIM_NOT_FOUND", "claimNotFound");
        case "already_reviewed": return answer(req, res, 409, "CLAIM_ALREADY_REVIEWED", "claimAlreadyReviewed");
        case "booking_changed": return answer(req, res, 409, "CLAIM_BOOKING_CHANGED", "claimBookingChanged");
        case "bad_decision": return answer(req, res, 400, "CLAIM_BAD_DECISION", "claimBadDecision");
        case "forbidden": return answer(req, res, 403, "FORBIDDEN", "claimNotAllowed");
        default: return answer(req, res, 500, "SERVER_ERROR", "internal");
      }
    } catch (err) { handleDbError(res, err, 503); }
  });

  router.post("/claims/:id/replacement", requireRole("Member"), async (req, res) => {
    if (!ID_RE.test(String(req.params.id))) return answer(req, res, 404, "CLAIM_NOT_FOUND", "claimNotFound");
    const sessionId = String(req.body?.sessionId ?? "").trim();
    if (!sessionId || sessionId.length > 20) return answer(req, res, 400, "SESSION_REQUIRED", "enterSession");
    try {
      const r = await pool.query("SELECT * FROM app_claim_replace($1, $2, $3)", [req.session.user.memberId, req.params.id, sessionId]);
      const row = r.rows[0];
      switch (row.status) {
        case "ok": return res.status(201).json({ ok: true, code: "REPLACEMENT_BOOKED", booking: { booking_id: row.booking_id }, message: message(req, "replacementBooked") });
        case "not_found": return answer(req, res, 404, "CLAIM_NOT_FOUND", "claimNotFound");
        case "not_confirmed": return answer(req, res, 409, "REPLACEMENT_NOT_CONFIRMED", "replacementNotConfirmed");
        case "already_used": return answer(req, res, 409, "REPLACEMENT_USED", "replacementUsed");
        default: return answer(req, res, 500, "SERVER_ERROR", "internal");
      }
    } catch (err) { handleDbError(res, err); }   // booking rules (slot taken, overlap, membership...) -> readable message, claim stays unused
  });

  return router;
}

module.exports = { claimRoutes };
