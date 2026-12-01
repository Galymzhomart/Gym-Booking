// mailer.js (Ruslan). Sends the password-reset e-mail.
// MAIL_MODE:
//   outbox   (default) writes outbox/<time>-<user>.eml and outbox/latest-reset-link.txt. No network needed.
//   ethereal           creates a free Ethereal test account on first use; the preview URL is printed to the console.
//   smtp               REAL sending. Gmail: SMTP_SERVICE=gmail, SMTP_USER=<your address>, SMTP_PASS=<16-character app password>.
//                      Any other server (Mailpit, own SMTP): SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS.
// Outbox files and console links contain a working reset link: use them for tests only, never in production.
const fs = require("fs");
const path = require("path");
const nodemailer = require("nodemailer");

const OUTBOX_DIR = path.join(__dirname, "outbox");

const texts = {
  kk: {
    locale: "kk-KZ",
    subject: "Gym Booking System — құпиясөзді қалпына келтіру",
    preheader: "Жаңа құпиясөз орнату үшін түймені басыңыз.",
    title: "Құпиясөзді қалпына келтіру",
    intro: "Gym Booking System жүйесіндегі аккаунтыңыздың құпиясөзін өзгерту туралы сұрау алдық.",
    button: "Құпиясөзді өзгерту",
    fallback: "Түйме ашылмаса, мына сілтемені браузерге көшіріп қойыңыз:",
    ttl: (m, until) => `Сілтеме ${m} минут жарамды — ${until} дейін (Алматы уақыты) және бір рет қана қолданылады.`,
    twofa: "Құпиясөзді өзгерткеннен кейін де кіру үшін Google Authenticator кодын енгізу керек болады.",
    ignore: "Бұл сұрауды сіз жасамаған болсаңыз, хатты елемеңіз: құпиясөз өзгермейді."
  },
  ru: {
    locale: "ru-RU",
    subject: "Gym Booking System — восстановление пароля",
    preheader: "Нажмите кнопку, чтобы задать новый пароль.",
    title: "Восстановление пароля",
    intro: "Мы получили запрос на смену пароля для вашего аккаунта в Gym Booking System.",
    button: "Сменить пароль",
    fallback: "Если кнопка не открывается, скопируйте эту ссылку в браузер:",
    ttl: (m, until) => `Ссылка действует ${m} минут — до ${until} (время Алматы) и срабатывает только один раз.`,
    twofa: "После смены пароля для входа по-прежнему понадобится код из Google Authenticator.",
    ignore: "Если вы не запрашивали восстановление, просто проигнорируйте письмо: пароль не изменится."
  },
  en: {
    locale: "en-GB",
    subject: "Gym Booking System — password recovery",
    preheader: "Press the button to set a new password.",
    title: "Password recovery",
    intro: "We received a request to change the password of your Gym Booking System account.",
    button: "Change password",
    fallback: "If the button does not open, copy this link into your browser:",
    ttl: (m, until) => `The link is valid for ${m} minutes — until ${until} (Almaty time) and works only once.`,
    twofa: "After the change you will still need the Google Authenticator code to sign in.",
    ignore: "If you did not request this, just ignore this e-mail: your password stays the same."
  }
};

const esc = (v) => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function formatUntil(date, locale) {
  try {
    return new Intl.DateTimeFormat(locale, { timeZone: "Asia/Almaty", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(date);
  } catch (_) {
    return date.toISOString();
  }
}

// Builds subject, plain text and HTML. Exported so that tests and screenshots can use the same text.
function buildResetEmail({ link, lang, ttlMinutes, now = new Date() }) {
  const t = texts[lang] || texts.ru;
  const until = formatUntil(new Date(now.getTime() + ttlMinutes * 60000), t.locale);
  const ttlLine = t.ttl(ttlMinutes, until);
  const safeLink = esc(link);

  const text = [t.title, "", t.intro, "", `${t.button}: ${link}`, "", ttlLine, t.twofa, "", t.ignore].join("\n");

  const html = `<!doctype html>
<html lang="${esc(lang in texts ? lang : "ru")}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(t.subject)}</title></head>
<body style="margin:0;padding:0;background:#f3f4f6;">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(t.preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:24px 12px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:14px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#111827;">
    <tr><td style="background:#111827;padding:18px 28px;color:#c6f36b;font-size:14px;font-weight:bold;letter-spacing:2px;">GYM BOOKING SYSTEM</td></tr>
    <tr><td style="padding:28px 28px 8px 28px;">
      <h1 style="margin:0 0 14px 0;font-size:22px;line-height:1.3;">${esc(t.title)}</h1>
      <p style="margin:0 0 22px 0;font-size:15px;line-height:1.6;">${esc(t.intro)}</p>
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 22px 0;"><tr>
        <td align="center" bgcolor="#c6f36b" style="border-radius:10px;"><a href="${safeLink}" style="display:inline-block;padding:14px 30px;font-size:15px;font-weight:bold;color:#111827;text-decoration:none;border-radius:10px;">${esc(t.button)}</a></td>
      </tr></table>
      <p style="margin:0 0 6px 0;font-size:13px;line-height:1.5;color:#4b5563;">${esc(t.fallback)}</p>
      <p style="margin:0 0 22px 0;font-size:13px;line-height:1.5;word-break:break-all;"><a href="${safeLink}" style="color:#2563eb;">${safeLink}</a></p>
      <p style="margin:0 0 8px 0;font-size:13px;line-height:1.5;color:#111827;"><strong>${esc(ttlLine)}</strong></p>
      <p style="margin:0 0 8px 0;font-size:13px;line-height:1.5;color:#4b5563;">${esc(t.twofa)}</p>
      <p style="margin:0 0 24px 0;font-size:13px;line-height:1.5;color:#4b5563;">${esc(t.ignore)}</p>
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
  return { subject: t.subject, text, html };
}

function createMailer(env = process.env) {
  const mode = String(env.MAIL_MODE || "outbox").toLowerCase();
  const from = env.MAIL_FROM || "Gym Booking <no-reply@gym.test>";
  let transportPromise = null;

  function smtpOptions() {
    const timeouts = { connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000 };
    const user = String(env.SMTP_USER || "").trim();
    const isGmail = String(env.SMTP_SERVICE || "").toLowerCase() === "gmail" || /(^|\.)gmail\.com$/i.test(env.SMTP_HOST || "");
    // Google shows the app password as four groups separated by spaces; the spaces are not part of it.
    const pass = isGmail ? String(env.SMTP_PASS || "").replace(/\s+/g, "") : String(env.SMTP_PASS || "");
    const auth = user ? { user, pass } : undefined;

    if (env.SMTP_SERVICE) {
      if (!user || !pass) throw new Error("MAIL_MODE=smtp with SMTP_SERVICE needs SMTP_USER and SMTP_PASS (for Gmail: an app password)");
      return { service: env.SMTP_SERVICE, auth, ...timeouts };
    }
    if (!env.SMTP_HOST) throw new Error("MAIL_MODE=smtp needs SMTP_SERVICE (e.g. gmail) or SMTP_HOST");
    if (isGmail && (!user || !pass)) throw new Error("Gmail SMTP needs SMTP_USER and SMTP_PASS (an app password)");
    return {
      host: env.SMTP_HOST,
      port: Number(env.SMTP_PORT || 1025),
      secure: env.SMTP_SECURE === "true",
      auth,
      ...timeouts
    };
  }

  function getTransport() {
    if (transportPromise) return transportPromise;
    if (mode === "smtp") {
      transportPromise = Promise.resolve().then(() => nodemailer.createTransport(smtpOptions()));
    } else if (mode === "ethereal") {
      transportPromise = nodemailer.createTestAccount().then(acc => {
        console.log(`Ethereal test mailbox created: ${acc.user} (web: https://ethereal.email/login)`);
        return nodemailer.createTransport({
          host: acc.smtp.host, port: acc.smtp.port, secure: acc.smtp.secure,
          auth: { user: acc.user, pass: acc.pass },
          connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 15000
        });
      });
    } else if (mode === "outbox") {
      transportPromise = Promise.resolve(nodemailer.createTransport({ streamTransport: true, buffer: true, newline: "unix" }));
    } else {
      transportPromise = Promise.reject(new Error(`Unknown MAIL_MODE: ${mode}`));
    }
    transportPromise.catch(() => { transportPromise = null; });
    return transportPromise;
  }

  // Checks the SMTP login at start-up, so a wrong app password is visible at once and not at the first reset.
  async function verify() {
    if (mode !== "smtp") return { ok: true, mode };
    try {
      const transport = await getTransport();
      await transport.verify();
      return { ok: true, mode };
    } catch (err) {
      return { ok: false, mode, error: err.message };
    }
  }

  async function sendResetEmail({ to, username, link, lang, ttlMinutes }) {
    const transport = await getTransport();
    const { subject, text, html } = buildResetEmail({ link, lang, ttlMinutes });
    const info = await transport.sendMail({ from, to, subject, text, html });

    if (mode === "outbox") {
      fs.mkdirSync(OUTBOX_DIR, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      const safeName = String(username).replace(/[^a-z0-9_-]/gi, "_");
      fs.writeFileSync(path.join(OUTBOX_DIR, `${stamp}-${safeName}.eml`), info.message);
      fs.writeFileSync(path.join(OUTBOX_DIR, "latest-reset-link.txt"), `${to}\n${link}\n`);
    } else if (mode === "ethereal") {
      console.log("Reset e-mail preview:", nodemailer.getTestMessageUrl(info));
    }
    return { mode };
  }

  return { mode, sendResetEmail, verify };
}

module.exports = { createMailer, buildResetEmail, OUTBOX_DIR };
