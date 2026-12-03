// membership_summary_routes.js (Shokan). Membership expiry & remaining visits summary.
// Mounted in server.js as:
//   app.use("/api", membershipSummaryRoutes(pool, { requireRole, handleDbError }));
//
// GET /api/membership/summary (role: Member)
// Returns:
//   {
//     status, state, expiry, daysLeft, visitLimit, visitsUsed, visitsRemaining,
//     freeze: { phase, startDate, endDate, days, oldExpiry, newExpiry } | null
//   }

const express = require("express");

function membershipSummaryRoutes(pool, { requireRole, handleDbError }) {
  const router = express.Router();

  router.get("/membership/summary", requireRole("Member"), async (req, res) => {
    try {
      const result = await pool.query(
        `
        SELECT state,
               status_text,
               to_char(expiry, 'YYYY-MM-DD') AS expiry,
               days_left,
               visit_limit,
               visits_used,
               visits_remaining,
               freeze_phase,
               to_char(freeze_start, 'YYYY-MM-DD') AS freeze_start,
               to_char(freeze_end, 'YYYY-MM-DD') AS freeze_end,
               freeze_days,
               to_char(freeze_old_expiry, 'YYYY-MM-DD') AS freeze_old_expiry,
               to_char(freeze_new_expiry, 'YYYY-MM-DD') AS freeze_new_expiry
        FROM public.app_membership_summary($1)
        `,
        [req.session.user.memberId]
      );

      if (!result.rowCount) {
        return res.status(404).json({ error: "Member not found", code: "MEMBER_NOT_FOUND" });
      }

      const row = result.rows[0];
      const isInactive = row.state === "inactive";

      const freeze = row.freeze_phase
        ? {
            phase: row.freeze_phase,
            startDate: row.freeze_start,
            endDate: row.freeze_end,
            days: row.freeze_days,
            oldExpiry: row.freeze_old_expiry,
            newExpiry: row.freeze_new_expiry
          }
        : null;

      res.json({
        status: row.status_text,
        state: row.state,
        expiry: isInactive ? null : row.expiry,
        daysLeft: isInactive ? null : row.days_left,
        visitLimit: isInactive ? null : row.visit_limit,
        visitsUsed: isInactive ? null : row.visits_used,
        visitsRemaining: isInactive ? null : row.visits_remaining,
        freeze
      });
    } catch (err) {
      handleDbError(res, err, 503);
    }
  });

  return router;
}

module.exports = { membershipSummaryRoutes };
