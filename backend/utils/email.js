const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  // Configure via env vars. Works with any SMTP provider (Gmail, SendGrid, Mailtrap, SES, etc).
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
  return transporter;
}

/**
 * Sends an email. In development, if SMTP env vars are not set, logs to console
 * instead of failing — so the reset-password flow stays testable without a mail server.
 */
async function sendEmail({ to, subject, html, text }) {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
    console.log('📧 [DEV MODE — no SMTP configured] Email would be sent:');
    console.log(`To: ${to}\nSubject: ${subject}\n${text || html}`);
    return { devMode: true };
  }

  const info = await getTransporter().sendMail({
    from: process.env.SMTP_FROM || `"College Hub" <no-reply@collegehub.app>`,
    to,
    subject,
    html,
    text,
  });
  return info;
}

module.exports = { sendEmail };
