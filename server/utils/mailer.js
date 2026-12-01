import nodemailer from 'nodemailer';

export function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendResetCodeEmail({ to, shopName, code }) {
  if (!isSmtpConfigured()) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEV SMTP FALLBACK] Reset code for ${shopName} (${to}): ${code}`);
      return { sent: false, devFallback: true };
    }
    throw new Error('SMTP email service is not configured on the server');
  }

  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  await transporter.sendMail({
    from,
    to,
    subject: `${shopName} — PIN Reset Code`,
    text: `Your ${shopName} PIN reset code is: ${code}\n\nThis code expires in 15 minutes.`,
    html: `
      <div style="font-family: sans-serif; max-width: 420px; margin: 0 auto; padding: 24px;">
        <h2 style="margin: 0 0 12px;">${shopName}</h2>
        <p style="margin: 0 0 16px; color: #444;">Use this verification code to reset your shop 4-digit PIN:</p>
        <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; padding: 14px 20px; background: #f4f4f5; border-radius: 8px; text-align: center;">
          ${code}
        </div>
        <p style="margin: 16px 0 0; font-size: 12px; color: #666;">This code expires in 15 minutes.</p>
      </div>
    `
  });

  return { sent: true, devFallback: false };
}
