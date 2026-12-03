const express = require("express");
const { randomBytes } = require("node:crypto");

const SETUP_TTL_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function encodeBase32(bytes) {
  let bits = 0;
  let buffer = 0;
  let key = "";
  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      key += BASE32[(buffer >>> bits) & 31];
    }
  }
  return key;
}

function registrationRoutes(pool, requireRole, message) {
  const router = express.Router();

  router.post("/register/start", (req, res) => {
    if (req.session.user) return res.sendStatus(409);
    const username = typeof req.body?.username === "string" ? req.body.username.trim().toLowerCase() : "";
    if (!/^[a-z0-9._-]{3,50}$/.test(username)) return res.status(400).json({ code: "REG_INPUT" });
    const secret = randomBytes(20);
    req.session.registration = {
      username,
      secret: secret.toString("hex"),
      expiresAt: Date.now() + SETUP_TTL_MS,
      attempts: 0
    };
    res.set("Cache-Control", "no-store").json({ key: encodeBase32(secret) });
  });

  router.post("/register/confirm", async (req, res) => {
    if (req.session.user) return res.sendStatus(409);
    const pending = req.session.registration;
    if (!pending || Date.now() >= pending.expiresAt || pending.attempts >= MAX_ATTEMPTS) {
      delete req.session.registration;
      return res.status(401).json({ code: "REG_EXPIRED" });
    }

    const fullName = typeof req.body?.fullName === "string" ? req.body.fullName.trim() : "";
    const username = typeof req.body?.username === "string" ? req.body.username.trim().toLowerCase() : "";
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (email.length > 254 || !/^[^@\s\0]+@[^@\s\0]+\.[^@\s\0]+$/.test(email)) {
      return res.status(400).json({ code: "REG_EMAIL_INVALID" });
    }
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
    if (!fullName || [...fullName].length > 100 || username !== pending.username ||
        [...password].length < 10 || Buffer.byteLength(password) > 72 ||
        /\0/.test(fullName + password) || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ code: "REG_INPUT" });
    }

    pending.attempts += 1;
    try {
      const { rows: [account] } = await pool.query(
        "SELECT * FROM public.app_register_member($1, $2, $3, $4, $5, $6)",
        [fullName, username, email, password, Buffer.from(pending.secret, "hex"), code]
      );
      if (!account) return res.status(401).json({ code: "REG_CODE" });

      delete req.session.registration;
      await new Promise((resolve, reject) => req.session.regenerate(err => err ? reject(err) : resolve()));
      const user = { userId: account.user_id, role: "Member", memberId: account.member_id };
      req.session.user = user;
      return res.status(201).json({ user });
    } catch (err) {
      if (err.code === "23505" && err.constraint === "app_users_username_key") {
        return res.status(409).json({ code: "REG_USERNAME" });
      }
      if (err.code === "23505" && err.constraint === "app_users_email_key") {
        return res.status(409).json({ code: "REG_EMAIL_TAKEN" });
      }
      console.error("Registration failed:", err.code || "no-code");
      return res.status(503).json({ error: message(req, "generic") });
    }
  });

  router.get("/membership/trial", requireRole("Member"), async (req, res) => {
    try {
      const { rows: [trial] } = await pool.query(
        "SELECT public.app_member_trial_expiry($1) AS expiry", [req.session.user.userId]
      );
      return res.json({ expiry: trial.expiry });
    } catch (err) {
      console.error("Trial lookup failed:", err.code || "no-code");
      return res.status(503).json({ error: message(req, "generic") });
    }
  });
  return router;
}

module.exports = { registrationRoutes };
