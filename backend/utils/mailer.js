const nodemailer = require('nodemailer');

let transporter = null;

const FROM_NAME = 'Extreme Beauty (Rw KGL)';

function getFromAddress() {
  return `"${FROM_NAME}" <${process.env.SMTP_FROM || process.env.EMAIL_USER || 'extremebeautyrw.com@gmail.com'}>`;
}

async function sendViaBrevoApi({ to, subject, html, text, from }) {
  if (!to || !String(to).trim()) {
    throw new Error('Brevo: recipient email (to) is required');
  }
  if (!from || !String(from).trim()) {
    throw new Error('Brevo: sender email (from) is required');
  }
  if (!subject || !String(subject).trim()) {
    throw new Error('Brevo: subject is required');
  }
  if ((!html || !String(html).trim()) && (!text || !String(text).trim())) {
    throw new Error('Brevo: htmlContent or textContent is required');
  }
  if (!process.env.BREVO_API_KEY) {
    throw new Error('Brevo: BREVO_API_KEY environment variable is not set');
  }

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': process.env.BREVO_API_KEY,
    },
    body: JSON.stringify({
      sender: {
        name: FROM_NAME,
        email: from,
      },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
      replyTo: {
        email: from,
      },
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.message || data.error || `Brevo API error ${res.status}`;
    throw new Error(`Brevo: ${msg}`);
  }
  return { delivered: true };
}

function getTransporter() {
  if (transporter) return transporter;

  const useBrevoApi = process.env.BREVO_API_KEY;
  const useResend = !useBrevoApi && process.env.RESEND_API_KEY;
  const useBrevoSmpt = !useBrevoApi && !useResend &&
    process.env.BREVO_SMTP_USER && process.env.BREVO_SMTP_PASS;
  const useGmail = !useBrevoApi && !useResend && !useBrevoSmpt &&
    process.env.EMAIL_USER && process.env.EMAIL_PASS &&
    process.env.EMAIL_USER !== 'your_email@gmail.com' &&
    process.env.EMAIL_PASS !== 'your_email_password';

  if (useBrevoApi) {
    transporter = { isBrevoApi: true };
  } else if (useResend) {
    transporter = { isResend: true, apiKey: process.env.RESEND_API_KEY };
  } else if (useBrevoSmpt) {
    transporter = nodemailer.createTransport({
      pool: true, // reuse one connection instead of a new SMTP handshake per email
      host: 'smtp-relay.brevo.com',
      port: 587,
      secure: false,
      auth: {
        user: process.env.BREVO_SMTP_USER,
        pass: process.env.BREVO_SMTP_PASS,
      },
    });
  } else if (useGmail) {
    transporter = nodemailer.createTransport({
      pool: true,
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      tls: {
        rejectUnauthorized: false,
      },
    });
  } else {
    transporter = null;
  }
  return transporter;
}

const COMPANY = {
  name: 'Extreme Beauty Lashes & Brows',
  address: '105 KG 9th Ave, Nyarutarama, Kigali, Rwanda',
  phone1: '+250 785 069 349',
  phone2: '+250 787 035 643',
  whatsappNumber: '+250 785 069 349',
  callNumber: '+250 787 035 643',
  whatsappDigits: '250785069349',
  callDigits: '250787035643',
  email: 'extremebeautyrw.com@gmail.com',
  hours: 'Every day, 8:00AM - 11:00PM',
  maps: 'https://maps.app.goo.gl/JVeG4xNRdoP4Dt4dA',
  instagram: '@extreme_beauty.rw',
};

function getTrackUrl() {
  const base = (process.env.SITE_URL || '').replace(/\/$/, '');
  return base ? `${base}/tracking` : 'https://www.extremebeautyrw.com/tracking';
}

function getAdminLoginUrl() {
  const base = (process.env.SITE_URL || '').replace(/\/$/, '');
  return base ? `${base}/admin/login` : 'https://www.extremebeautyrw.com/admin/login';
}

const MOBILE_CSS = `<style>
  @media only screen and (max-width:600px) {
    .eb-wrap { width:100% !important; max-width:100% !important; }
    .eb-pad { padding:24px 16px !important; }
    .eb-header-pad { padding:28px 16px !important; }
    .eb-footer-pad { padding:20px 16px !important; }
    .eb-detail td { display:block !important; width:100% !important; padding:11px 16px !important; box-sizing:border-box !important; }
    .eb-detail tr td:first-child { border-bottom:none !important; }
    .eb-contact td { display:block !important; width:100% !important; padding:5px 0 !important; }
    .eb-btn { display:block !important; width:100% !important; box-sizing:border-box !important; text-align:center !important; }
    .eb-two-col td { display:block !important; width:100% !important; padding:5px 0 !important; }
    .eb-header-title { font-size:20px !important; letter-spacing:4px !important; }
    .eb-sub-title { font-size:10px !important; letter-spacing:3px !important; }
  }
</style>`;

async function sendBookingConfirmation(to, { name, service, date, time, bookingRef, phone, premiumCovered, price: regularPrice = 'On Request', discount }) {
  const t = getTransporter();
  const fromName = 'Extreme Beauty';

  if (!t) {
    console.log(`[Booking] Email not configured. Booking confirmation for ${to}: ref ${bookingRef}`);
    return { delivered: false };
  }

  const price = premiumCovered ? 'Covered by your Lash Membership' : (discount ? discount.price : regularPrice);
  const priceHtml = discount
    ? `${escapeHtml(price)} <span style="font-size:13px; color:#8a8272; font-weight:400; text-decoration:line-through;">${escapeHtml(regularPrice)}</span>`
    : escapeHtml(price);
  const discountHtml = discount ? `
        <div style="background:#111111; border-radius:12px; padding:18px 22px; margin-bottom:22px; text-align:center;">
          <p style="font-size:20px; font-weight:700; color:#d4af62; margin:0 0 4px;">You have ${discount.percent}% off!</p>
          <p style="font-size:14px; color:#ffffff; line-height:1.6; margin:0;">Thank you for booking with us. Your discount is already taken off: you pay <strong>${escapeHtml(discount.price)}</strong> instead of ${escapeHtml(regularPrice)}.</p>
        </div>` : '';
  const subject = `Booking Confirmed — ${bookingRef}`;
  const html = `
    <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">${MOBILE_CSS}</head><body style="margin:0;padding:0;background:#f5f5f5;">
    <div class="eb-wrap" style="font-family:Arial, Helvetica, sans-serif; max-width:620px; margin:auto; background:#ffffff; border:1px solid #e8e1d6; border-radius:14px; overflow:hidden;">
      <div class="eb-header-pad" style="background:linear-gradient(135deg, #b8956a 0%, #d4af62 50%, #c9a067 100%); padding:40px 28px; text-align:center;">
        <p class="eb-header-title" style="font-size:26px; letter-spacing:6px; color:#ffffff; margin:0 0 8px; font-weight:700;">EXTREME <span style="font-weight:300;">BEAUTY</span></p>
        <div style="width:44px; height:2px; background:rgba(255,255,255,0.6); margin:0 auto 10px;"></div>
        <p class="eb-sub-title" style="font-size:12px; letter-spacing:4px; color:rgba(255,255,255,0.9); margin:0; font-weight:600; text-transform:uppercase;">Booking Confirmation</p>
      </div>
      <div class="eb-pad" style="padding:36px 38px;">
        <div style="text-align:center; margin-bottom:28px;">
          <div style="width:64px; height:64px; background:#b8956a; border-radius:50%; margin:0 auto 16px; line-height:64px; font-size:30px; color:#ffffff;">&#10003;</div>
          <h2 style="font-size:23px; font-weight:700; color:#111111; margin:0 0 6px;">Hi ${escapeHtml(name || 'Valued Client')},</h2>
          <p style="font-size:15px; color:#555555; line-height:1.7; margin:0;">Your appointment has been <strong style="color:#b8956a;">confirmed</strong>!<br>Here are your booking details:</p>
        </div>
${discountHtml}

        <div style="border:1px solid #f0e9dd; border-radius:12px; overflow:hidden; margin-bottom:22px;">
          <div style="background:#faf6ee; padding:14px 22px; border-bottom:1px solid #f0e9dd; text-align:center;">
            <p style="font-size:11px; letter-spacing:2px; color:#b99b55; margin:0 0 4px; font-weight:700; text-transform:uppercase;">Booking Reference</p>
            <p style="font-size:24px; font-weight:700; color:#b8956a; letter-spacing:2px; margin:0;">${bookingRef}</p>
          </div>
          <table class="eb-detail" style="width:100%; border-collapse:collapse;">
            <tr>
              <td style="padding:14px 22px; border-bottom:1px solid #f3ede2; font-size:13px; color:#8a8272; width:38%; font-weight:600;">Service</td>
              <td style="padding:14px 22px; border-bottom:1px solid #f3ede2; font-size:15px; color:#111111; font-weight:600;">${escapeHtml(service)}</td>
            </tr>
            <tr>
              <td style="padding:14px 22px; border-bottom:1px solid #f3ede2; font-size:13px; color:#8a8272; font-weight:600;">Price</td>
              <td style="padding:14px 22px; border-bottom:1px solid #f3ede2; font-size:16px; color:#b8956a; font-weight:700;">${priceHtml}</td>
            </tr>
            <tr>
              <td style="padding:14px 22px; border-bottom:1px solid #f3ede2; font-size:13px; color:#8a8272; font-weight:600;">Date</td>
              <td style="padding:14px 22px; border-bottom:1px solid #f3ede2; font-size:15px; color:#111111;">${date}</td>
            </tr>
            <tr>
              <td style="padding:14px 22px; border-bottom:1px solid #f3ede2; font-size:13px; color:#8a8272; font-weight:600;">Time</td>
              <td style="padding:14px 22px; border-bottom:1px solid #f3ede2; font-size:15px; color:#111111;">${time}</td>
            </tr>
            ${phone ? `<tr>
              <td style="padding:14px 22px; font-size:13px; color:#8a8272; font-weight:600;">Phone</td>
              <td style="padding:14px 22px; font-size:15px; color:#111111;">${phone}</td>
            </tr>` : ''}
          </table>
        </div>

        <p style="font-size:13px; color:#777777; line-height:1.7; margin:0 0 20px; text-align:center;">You can <strong>track your booking status</strong> anytime using your booking reference code on our website.</p>
        <div style="text-align:center; margin-bottom:26px;">
          <a href="${getTrackUrl()}" class="eb-btn" style="display:inline-block; background:linear-gradient(135deg, #b8956a 0%, #d4af62 100%); color:#ffffff; text-decoration:none; font-size:13px; letter-spacing:1px; padding:14px 36px; border-radius:40px; text-transform:uppercase; font-weight:700;">Track My Booking</a>
        </div>

        <div style="background:#faf6ee; border:1px solid #f0e9dd; border-radius:12px; padding:22px 24px; margin-bottom:26px;">
          <p style="font-size:13px; font-weight:700; color:#b8956a; text-transform:uppercase; letter-spacing:2px; margin:0 0 14px; text-align:center;">Get in Touch</p>
          <table class="eb-contact" style="width:100%; border-collapse:collapse;">
            <tr>
              <td style="padding:7px 0; font-size:12px; color:#8a8272; width:34%; font-weight:600;">Location</td>
              <td style="padding:7px 0; font-size:13px; color:#111111;"><a href="${COMPANY.maps}" style="color:#111111; text-decoration:underline;">${COMPANY.address}</a></td>
            </tr>
            <tr>
              <td style="padding:7px 0; font-size:12px; color:#8a8272; font-weight:600;">Contact</td>
              <td style="padding:7px 0;">
                <table class="eb-two-col" style="width:100%; border-collapse:separate; border-spacing:6px 0;">
                  <tr>
                    <td style="width:50%; border:1px solid #e6dcc8; border-radius:9px; padding:10px 12px; text-align:center; background:#ffffff;">
                      <p style="margin:0 0 4px; font-size:11px; color:#8a8272; font-weight:700; letter-spacing:1px; text-transform:uppercase;">Call us</p>
                      <a href="tel:${COMPANY.callDigits}" style="font-size:13px; color:#b8956a; font-weight:700; text-decoration:none; white-space:nowrap;">${COMPANY.callNumber}</a>
                    </td>
                    <td style="width:50%; border:1px solid #67c15e; border-radius:9px; padding:10px 12px; text-align:center; background:#f0fbe9;">
                      <p style="margin:0 0 4px; font-size:11px; color:#3e8e3a; font-weight:700; letter-spacing:1px; text-transform:uppercase;">WhatsApp</p>
                      <a href="https://wa.me/${COMPANY.whatsappDigits}" style="font-size:13px; color:#128C7E; font-weight:700; text-decoration:none; white-space:nowrap;">${COMPANY.whatsappNumber}</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:7px 0; font-size:12px; color:#8a8272; font-weight:600;">Email</td>
              <td style="padding:7px 0; font-size:13px; color:#111111;">${COMPANY.email}</td>
            </tr>
            <tr>
              <td style="padding:7px 0; font-size:12px; color:#8a8272; font-weight:600;">Working Hours</td>
              <td style="padding:7px 0; font-size:13px; color:#111111;">${COMPANY.hours}</td>
            </tr>
            <tr>
              <td style="padding:7px 0; font-size:12px; color:#8a8272; font-weight:600;">Instagram</td>
              <td style="padding:7px 0; font-size:13px; color:#111111;">${COMPANY.instagram}</td>
            </tr>
          </table>
        </div>

        <div style="text-align:center; padding-top:18px; border-top:1px solid #f3ede2;">
          <p style="font-size:14px; color:#333333; margin:0; font-family:Georgia, serif; font-style:italic;">We look forward to seeing you!</p>
        </div>
      </div>
      <div class="eb-footer-pad" style="background:#111111; padding:26px 24px; text-align:center;">
        <p style="font-size:13px; color:#d4af62; margin:0 0 6px; font-weight:700; letter-spacing:2px;">${COMPANY.name}</p>
        <p style="font-size:11px; color:#9a8b6f; margin:0;">${COMPANY.address}</p>
        <p style="font-size:11px; color:#9a8b6f; margin:4px 0 0;">${COMPANY.callNumber} \u00B7 ${COMPANY.email} \u00B7 WhatsApp ${COMPANY.whatsappNumber}</p>
      </div>
    </div>
    </body></html>
  `;
  const text = `Hi ${name || 'there'},\n\nYour booking is confirmed!\n\nRef: ${bookingRef}\nService: ${service}\nPrice: ${price}${discount ? ` (${discount.percent}% discount, instead of ${regularPrice})` : ''}\nDate: ${date}\nTime: ${time}\n\nYou can track your booking on our website using your reference code.\n\n${COMPANY.name}\n${COMPANY.address}\nPhone: ${COMPANY.phone1} / ${COMPANY.phone2}\nEmail: ${COMPANY.email}\nHours: ${COMPANY.hours}\nCall: ${COMPANY.callNumber}\nWhatsApp: ${COMPANY.whatsappNumber}`;

  // deliverEmail covers every provider (Brevo API, Resend, SMTP) and never throws.
  return deliverEmail({ to, subject, html, text, tag: 'Booking' });
}

async function sendBookingStatusUpdate(to, { name, bookingRef, status }) {
  const t = getTransporter();
  const fromName = 'Extreme Beauty';

  if (!t) {
    console.log(`[Booking] Email not configured. Status update for ${to}: ${status}`);
    return { delivered: false };
  }

  const statusColors = {
    approved: '#2e7d32',
    confirmed: '#b8956a',
    cancelled: '#c62828',
    completed: '#555555',
    pending: '#ef9a2a',
  };
  const color = statusColors[status] || '#b8956a';

  const subject = `Booking ${status} — ${bookingRef}`;
  const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);
  const html = `
    <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">${MOBILE_CSS}</head><body style="margin:0;padding:0;background:#f5f5f5;">
    <div class="eb-wrap" style="font-family:Arial, Helvetica, sans-serif; max-width:600px; margin:auto; background:#ffffff; border:1px solid #e8e1d6; border-radius:14px; overflow:hidden;">
      <div class="eb-header-pad" style="background:linear-gradient(135deg, #b8956a 0%, #d4af62 50%, #c9a067 100%); padding:32px 28px; text-align:center;">
        <p class="eb-header-title" style="font-size:22px; letter-spacing:6px; color:#ffffff; margin:0 0 8px; font-weight:700;">EXTREME <span style="font-weight:300;">BEAUTY</span></p>
        <div style="width:44px; height:2px; background:rgba(255,255,255,0.6); margin:0 auto 10px;"></div>
        <p class="eb-sub-title" style="font-size:11px; letter-spacing:4px; color:rgba(255,255,255,0.85); margin:0; font-weight:600; text-transform:uppercase;">Booking Update</p>
      </div>
      <div class="eb-pad" style="padding:34px 36px; text-align:center;">
        <h2 style="font-size:22px; font-weight:700; color:#111111; margin:0 0 8px;">Hi ${name || 'there'},</h2>
        <p style="font-size:14px; color:#555555; line-height:1.7; margin:0 0 20px;">Your booking status has been updated.</p>
        <div style="display:inline-block; background:${color}; color:#ffffff; border-radius:30px; padding:12px 34px; font-size:16px; font-weight:700; letter-spacing:1px; text-transform:uppercase; margin-bottom:20px;">${statusLabel}</div>
        <p style="font-size:14px; color:#333333; line-height:1.7; margin:0;">Booking Reference: <strong style="color:#b8956a; letter-spacing:1px;">${bookingRef}</strong></p>
        <div style="background:#faf6ee; border:1px solid #f0e9dd; border-radius:10px; padding:18px; margin:24px 0 0;">
          <p style="font-size:13px; color:#777777; line-height:1.7; margin:0;">To view the full details or check for any further updates, please visit our website and track your booking with your reference code.</p>
        </div>
        <div style="text-align:center; margin-top:24px;">
          <a href="${getTrackUrl()}" class="eb-btn" style="display:inline-block; background:linear-gradient(135deg, #b8956a 0%, #d4af62 100%); color:#ffffff; text-decoration:none; font-size:13px; letter-spacing:1px; padding:14px 36px; border-radius:40px; text-transform:uppercase; font-weight:700;">Track Booking</a>
        </div>
        <p style="font-size:13px; color:#888888; line-height:1.7; margin:22px 0 0;">If you have any questions, please contact us. We're happy to help!</p>
      </div>
      <div class="eb-footer-pad" style="background:#111111; padding:24px 24px; text-align:center;">
        <p style="font-size:13px; color:#d4af62; margin:0 0 4px; font-weight:700; letter-spacing:2px;">EXTREME BEAUTY LASHES &amp; BROWS</p>
        <p style="font-size:11px; color:#9a8b6f; margin:0;">105 KG 9th Ave, Nyarutarama, Kigali · +250 785 069 349</p>
      </div>
    </div>
    </body></html>
  `;
  const text = `Hi ${name || 'there'},\n\nYour booking ${bookingRef} has been ${statusLabel.toLowerCase()}.\n\nContact us if you have any questions.`;

  try {
    if (t.isBrevoApi) {
      await sendViaBrevoApi({
        to,
        from: process.env.SMTP_FROM || process.env.EMAIL_USER || 'extremebeautyrw.com@gmail.com',
        subject,
        html,
        text,
      });
    } else {
      await t.sendMail({
        from: getFromAddress(),
        to,
        subject,
        html,
        text,
        reply_to: process.env.SMTP_FROM || process.env.EMAIL_USER || undefined,
      });
    }
    return { delivered: true };
  } catch (e) {
    console.log(`[Booking] Status update email failed for ${to}: ${e.message}`);
    return { delivered: false, error: e.message };
  }
}

async function sendOtpEmail(to, code) {
  const t = getTransporter();

  if (!t) {
    console.log(`[OTP] Email not configured. OTP for ${to}: ${code}`);
    return { delivered: false, code };
  }

  const subject = 'Your Extreme Beauty admin verification code';
  const html = `
    <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">${MOBILE_CSS}</head><body style="margin:0;padding:0;background:#f5f5f5;">
    <div class="eb-wrap" style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #eee;border-radius:12px;">
      <div style="text-align:center;padding-bottom:20px;border-bottom:1px solid #f0f0f0;">
        <p style="font-size:12px;letter-spacing:3px;color:#b8956a;margin:0 0 4px;">EXTREME BEAUTY</p>
        <p style="font-size:18px;font-weight:600;color:#111;margin:0;">Admin Sign-In Verification</p>
      </div>
      <div style="padding:24px 8px;text-align:center;">
        <p style="font-size:14px;color:#555;margin:0 0 16px;">Use the code below to verify your sign-in. This code expires in 3 minutes.</p>
        <div style="display:inline-block;background:#f7f5f2;border:1px dashed #b8956a;border-radius:10px;padding:14px 32px;letter-spacing:8px;font-size:28px;font-weight:700;color:#111;">${code}</div>
        <p style="font-size:12px;color:#999;margin-top:18px;">If you didn't request this, you can safely ignore this email.</p>
      </div>
      <div style="border-top:1px solid #f0f0f0;padding-top:14px;text-align:center;">
        <p style="font-size:11px;color:#bbb;margin:0;">Extreme Beauty Lashes &amp; Brows · Nyarutarama, Kigali</p>
      </div>
    </div>
    </body></html>
  `;

  const text = `Use code ${code} to sign in to your Extreme Beauty admin dashboard. It expires in 3 minutes. If you didn't request this, ignore this email.`;

  if (t.isBrevoApi) {
    try {
      await sendViaBrevoApi({
        to,
        from: process.env.SMTP_FROM || process.env.EMAIL_USER || 'extremebeautyrw.com@gmail.com',
        subject,
        html,
        text,
      });
      return { delivered: true };
    } catch (e) {
      console.log(`[OTP] Brevo delivery failed. OTP for ${to}: ${code}`);
      return { delivered: false, code };
    }
  }

  if (t.isResend) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${t.apiKey}`,
        },
        body: JSON.stringify({
          from: `"${FROM_NAME}" <${process.env.RESEND_FROM || process.env.EMAIL_USER || 'onboarding@resend.dev'}>`,
          to,
          subject,
          html,
          text,
          reply_to: process.env.EMAIL_USER || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        console.log(`[OTP] Resend delivery failed. OTP for ${to}: ${code}`);
        return { delivered: false, code };
      }
      return { delivered: true };
    } catch (e) {
      console.log(`[OTP] Resend error. OTP for ${to}: ${code}`);
      return { delivered: false, code };
    }
  }

  try {
    await t.sendMail({
      from: getFromAddress(),
      to,
      subject,
      html,
      text,
    });
    return { delivered: true };
  } catch (e) {
    console.log(`[OTP] delivery failed. OTP for ${to}: ${code}`);
    return { delivered: false, code };
  }
}

async function sendReplyEmail(to, { subject, message, originalSubject }) {
  const t = getTransporter();

  if (!t) {
    console.log(`[Reply] Email not configured. Reply for ${to}: ${message}`);
    return { delivered: false };
  }

  const safeMessage = String(message || '').replace(/\n/g, '<br/>');
  const html = `
    <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">${MOBILE_CSS}</head><body style="margin:0;padding:0;background:#f5f5f5;">
    <div class="eb-wrap" style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #eee;border-radius:12px;">
      <div style="text-align:center;padding-bottom:18px;border-bottom:1px solid #f0f0f0;">
        <p style="font-size:12px;letter-spacing:3px;color:#b8956a;margin:0 0 4px;">EXTREME BEAUTY</p>
        <p style="font-size:18px;font-weight:600;color:#111;margin:0;">Studio Reply</p>
      </div>
      <div style="padding:22px 6px;">
        <p style="font-size:14px;color:#333;line-height:1.6;">${safeMessage}</p>
        <div style="margin-top:20px;padding:14px;background:#f7f5f2;border-left:3px solid #b8956a;border-radius:8px;font-size:12px;color:#888;line-height:1.6;">
          <p style="margin:0 0 4px;color:#555;font-weight:600;">Your original message${originalSubject ? ` — ${originalSubject}` : ''}</p>
        </div>
      </div>
      <div style="border-top:1px solid #f0f0f0;padding-top:14px;text-align:center;">
        <p style="font-size:11px;color:#bbb;margin:0;">Extreme Beauty Lashes &amp; Brows · Nyarutarama, Kigali</p>
      </div>
    </div>
    </body></html>
  `;

  const text = message;
  const sendOptions = {
    subject: subject || 'Reply from Extreme Beauty',
    html,
    text,
    reply_to: process.env.EMAIL_USER || undefined,
  };

  if (t.isBrevoApi) {
    try {
      await sendViaBrevoApi({
        to,
        from: process.env.SMTP_FROM || process.env.EMAIL_USER || 'extremebeautyrw.com@gmail.com',
        subject: sendOptions.subject,
        html: sendOptions.html,
        text: sendOptions.text,
      });
      return { delivered: true };
    } catch (e) {
      console.log(`[Reply] Brevo delivery failed for ${to}: ${e.message}`);
      return { delivered: false, error: e.message };
    }
  }

  if (t.isResend) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${t.apiKey}`,
        },
        body: JSON.stringify({
          from: `${FROM_NAME} <${process.env.RESEND_FROM || process.env.EMAIL_USER || 'onboarding@resend.dev'}>`,
          to,
          ...sendOptions,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        console.log(`[Reply] Resend delivery failed for ${to}`);
        return { delivered: false, error: data.message || 'Delivery failed' };
      }
      return { delivered: true };
    } catch (e) {
      console.log(`[Reply] Resend error for ${to}`);
      return { delivered: false, error: e.message };
    }
  }

  try {
    await t.sendMail({
      from: getFromAddress(),
      to,
      subject: sendOptions.subject,
      html,
      text,
    });
    return { delivered: true };
  } catch (e) {
    console.log(`[Reply] delivery failed for ${to}: ${e.message}`);
    return { delivered: false, error: e.message };
  }
}

function getAdminBookingUrl(id) {
  const base = (process.env.SITE_URL || 'https://www.extremebeautyrw.com').replace(/\/$/, '');
  return id ? `${base}/admin/bookings?open=${encodeURIComponent(String(id))}` : `${base}/admin/bookings`;
}

// Digits only, with Rwanda's 250 code added to local numbers (07xx...), for tel: and wa.me links.
function phoneDigits(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.startsWith('0')) d = `250${d.slice(1)}`;
  else if (d.length === 9 && d.startsWith('7')) d = `250${d}`;
  return d;
}

/**
 * Tells the studio about a new booking: everything needed to prepare for it and reach the client,
 * without opening the dashboard. Every value typed by the client is escaped.
 * daySchedule: the other active bookings on the same day, [{ time, service, name }], sorted by time.
 */
async function sendAdminNewBooking({
  id, name, service, date, time, bookingRef, email, phone, message, premium, createdAt, daySchedule = [], price: regularPrice = 'On Request', discount,
}) {
  const to = process.env.ADMIN_EMAIL || process.env.SMTP_FROM || process.env.EMAIL_USER;
  if (!to) {
    console.log('[Booking] No admin email configured for new-booking notification.');
    return { delivered: false };
  }
  const isMember = Boolean(premium && premium.membershipRef);
  const price = isMember && premium.covered
    ? `Covered by membership (${premium.membershipRef})`
    : (discount ? `${discount.price} (${discount.percent}% discount, instead of ${regularPrice})` : regularPrice);
  const bookedAt = createdAt
    ? new Date(createdAt).toLocaleString('en-GB', { timeZone: 'Africa/Kigali', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '';
  const digits = phoneDigits(phone);
  const dashboardUrl = getAdminBookingUrl(id);

  const subject = `${isMember ? '★ PRIORITY · ' : ''}New booking: ${service} · ${date} at ${time} · ${name} (${bookingRef})`;

  const label = 'padding:12px 18px; border-bottom:1px solid #f3ede2; background:#faf6ee; font-size:11px; color:#8a8272; width:34%; font-weight:700; text-transform:uppercase; letter-spacing:1px; vertical-align:top;';
  const cell = 'padding:12px 18px; border-bottom:1px solid #f3ede2; font-size:14px; color:#111111;';
  const row = (k, v, extra = '') => `<tr><td style="${label}">${k}</td><td style="${cell}${extra}">${v}</td></tr>`;

  const rows = [
    row('Service', `<strong>${escapeHtml(service)}</strong>`),
    row('Date', `<strong>${escapeHtml(date)}</strong>`),
    row('Time', `<strong style="font-size:16px;">${escapeHtml(time)}</strong>`),
    row('Price', escapeHtml(price), ' color:#b8956a; font-weight:700;'),
    row('Client', escapeHtml(name || '—')),
    row('Phone', phone ? `<a href="tel:+${digits}" style="color:#111111;">${escapeHtml(phone)}</a>` : '—'),
    row('Email', email ? `<a href="mailto:${escapeHtml(email)}" style="color:#111111;">${escapeHtml(email)}</a>` : '—'),
    isMember ? row('Membership', `&#9733; ${escapeHtml(premium.membershipRef)} · ${premium.plan === 'annual' ? 'Annual VIP' : 'Monthly'}<br><span style="font-size:12px; color:#555555;">${premium.covered ? 'Lash service: covered, nothing to charge.' : 'Not a lash service: charge as usual.'}</span>`) : '',
    row('Client notes', message ? `<span style="white-space:pre-wrap;">${escapeHtml(message)}</span>` : '<span style="color:#9a9a9a;">None</span>'),
    row('Reference', escapeHtml(bookingRef), ' color:#b8956a; font-weight:700; letter-spacing:1px;'),
    row('Booked at', escapeHtml(bookedAt || '—'), ' border-bottom:none; color:#555555;'),
  ].join('');

  const others = daySchedule.filter((b) => b.time !== time || b.name !== name);
  const scheduleHtml = others.length
    ? `<p style="font-size:12px; font-weight:700; color:#8a8272; text-transform:uppercase; letter-spacing:1px; margin:24px 0 8px;">Also booked on ${escapeHtml(date)} (${others.length})</p>
       <table style="width:100%; border-collapse:collapse; font-size:13px;">${others.map((b) => `
         <tr><td style="padding:6px 0; width:60px; font-weight:700; color:#111111;">${escapeHtml(b.time)}</td>
         <td style="padding:6px 0; color:#555555;">${escapeHtml(b.service)} · ${escapeHtml(b.name)}</td></tr>`).join('')}
       </table>`
    : `<p style="font-size:13px; color:#555555; margin:22px 0 0;">This is the only booking on ${escapeHtml(date)} so far.</p>`;

  const button = (href, text, bg, color = '#ffffff') => `<a href="${href}" class="eb-btn" style="display:inline-block; margin:4px; background:${bg}; color:${color}; text-decoration:none; font-size:12px; font-weight:700; letter-spacing:1px; text-transform:uppercase; padding:11px 18px; border-radius:30px;">${text}</a>`;
  const actions = [
    button(dashboardUrl, 'Open in dashboard', '#111111', '#e3cfae'),
    digits ? button(`https://wa.me/${digits}`, 'WhatsApp client', '#25D366') : '',
    digits ? button(`tel:+${digits}`, 'Call client', '#b8956a') : '',
  ].join('');

  const html = `
    <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">${MOBILE_CSS}</head><body style="margin:0;padding:0;background:#f5f5f5;">
    <div class="eb-wrap" style="font-family:Arial, Helvetica, sans-serif; max-width:600px; margin:auto; background:#ffffff; border:1px solid #e8e1d6; border-radius:14px; overflow:hidden;">
      <div class="eb-header-pad" style="background:${isMember ? '#111111' : 'linear-gradient(135deg, #b8956a 0%, #d4af62 50%, #c9a067 100%)'}; padding:26px 28px; text-align:center;">
        <p class="eb-sub-title" style="font-size:11px; letter-spacing:4px; color:${isMember ? '#d4b896' : 'rgba(255,255,255,0.9)'}; margin:0 0 8px; font-weight:700; text-transform:uppercase;">${isMember ? '&#9733; Priority · Lash Member booking' : 'New booking'}</p>
        <p style="font-size:22px; color:#ffffff; margin:0; font-weight:700;">${escapeHtml(service)}</p>
        <p style="font-size:15px; color:${isMember ? '#e3cfae' : '#ffffff'}; margin:6px 0 0;">${escapeHtml(date)} at <strong>${escapeHtml(time)}</strong></p>
      </div>
      <div class="eb-pad" style="padding:26px 30px;">
        <p style="font-size:14px; color:#555555; line-height:1.6; margin:0 0 18px;"><strong style="color:#111111;">${escapeHtml(name || 'A client')}</strong> booked online. The time is now reserved and the client has received a confirmation${email ? ' by email' : ''}.</p>
        <table class="eb-detail" style="width:100%; border-collapse:collapse; border:1px solid #f0e9dd;">${rows}</table>
        ${scheduleHtml}
        <div style="text-align:center; margin-top:26px;">${actions}</div>
      </div>
      <div class="eb-footer-pad" style="background:#111111; padding:18px 24px; text-align:center;">
        <p style="font-size:12px; color:#d4af62; margin:0; font-weight:600; letter-spacing:1px;">EXTREME BEAUTY LASHES &amp; BROWS · Studio notification</p>
      </div>
    </div>
    </body></html>
  `;

  const text = [
    `${isMember ? 'PRIORITY (Lash Member) - ' : ''}New booking`,
    '',
    `Service: ${service}`,
    `Date: ${date}`,
    `Time: ${time}`,
    `Price: ${price}`,
    `Client: ${name}`,
    `Phone: ${phone || '-'}`,
    `Email: ${email || '-'}`,
    isMember ? `Membership: ${premium.membershipRef} (${premium.covered ? 'covered' : 'not covered, charge as usual'})` : null,
    `Notes: ${message || 'None'}`,
    `Reference: ${bookingRef}`,
    bookedAt ? `Booked at: ${bookedAt}` : null,
    '',
    others.length ? `Also booked that day:\n${others.map((b) => `  ${b.time}  ${b.service} - ${b.name}`).join('\n')}` : 'Only booking that day so far.',
    '',
    `Open in dashboard: ${dashboardUrl}`,
    digits ? `WhatsApp: https://wa.me/${digits}` : null,
  ].filter((l) => l !== null).join('\n');

  return deliverEmail({ to, subject, html, text, tag: 'Booking admin' });
}

async function sendAdminStatusUpdate({ name, bookingRef, status, email, phone }) {
  const to = process.env.ADMIN_EMAIL || process.env.SMTP_FROM || process.env.EMAIL_USER;
  if (!to) {
    console.log('[Booking] No admin email configured for status notification.');
    return { delivered: false };
  }
  const t = getTransporter();
  if (!t) {
    console.log('[Booking] Email not configured. Skipping admin status notification.');
    return { delivered: false };
  }
  const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);
  const subject = `Booking ${statusLabel} — ${bookingRef}`;
  const html = `
    <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">${MOBILE_CSS}</head><body style="margin:0;padding:0;background:#f5f5f5;">
    <div class="eb-wrap" style="font-family:Arial, Helvetica, sans-serif; max-width:600px; margin:auto; background:#ffffff; border:1px solid #e8e1d6; border-radius:14px; overflow:hidden;">
      <div class="eb-header-pad" style="background:linear-gradient(135deg, #b8956a 0%, #d4af62 50%, #c9a067 100%); padding:30px 28px; text-align:center;">
        <p class="eb-header-title" style="font-size:21px; letter-spacing:5px; color:#ffffff; margin:0 0 8px; font-weight:700;">EXTREME <span style="font-weight:300;">BEAUTY</span></p>
        <div style="width:44px; height:2px; background:rgba(255,255,255,0.6); margin:0 auto 10px;"></div>
        <p class="eb-sub-title" style="font-size:11px; letter-spacing:4px; color:rgba(255,255,255,0.85); margin:0; font-weight:600; text-transform:uppercase;">Booking Status Update</p>
      </div>
      <div class="eb-pad" style="padding:30px 36px;">
        <h2 style="font-size:20px; font-weight:700; color:#111111; margin:0 0 8px;">Booking status changed</h2>
        <p style="font-size:14px; color:#555555; line-height:1.7; margin:0 0 22px;">The status of the following booking was updated by the studio:</p>
        <table class="eb-detail" style="width:100%; border-collapse:collapse; border:1px solid #f0e9dd; border-radius:10px;">
          <tr>
            <td style="padding:13px 20px; border-bottom:1px solid #f3ede2; background:#faf6ee; font-size:12px; color:#8a8272; width:38%; font-weight:700; text-transform:uppercase; letter-spacing:1px;">Client</td>
            <td style="padding:13px 20px; border-bottom:1px solid #f3ede2; font-size:14px; color:#111111; font-weight:600;">${name || '—'}</td>
          </tr>
          <tr>
            <td style="padding:13px 20px; border-bottom:1px solid #f3ede2; background:#faf6ee; font-size:12px; color:#8a8272; font-weight:700; text-transform:uppercase; letter-spacing:1px;">Reference</td>
            <td style="padding:13px 20px; border-bottom:1px solid #f3ede2; font-size:14px; color:#b8956a; font-weight:700;">${bookingRef}</td>
          </tr>
          <tr>
            <td style="padding:13px 20px; border-bottom:1px solid #f3ede2; background:#faf6ee; font-size:12px; color:#8a8272; font-weight:700; text-transform:uppercase; letter-spacing:1px;">New Status</td>
            <td style="padding:13px 20px; border-bottom:1px solid #f3ede2; font-size:14px; color:#111111; font-weight:700;">${statusLabel}</td>
          </tr>
          <tr>
            <td style="padding:13px 20px; border-bottom:1px solid #f3ede2; background:#faf6ee; font-size:12px; color:#8a8272; font-weight:700; text-transform:uppercase; letter-spacing:1px;">Email</td>
            <td style="padding:13px 20px; border-bottom:1px solid #f3ede2; font-size:14px; color:#111111;">${email || '—'}</td>
          </tr>
          <tr>
            <td style="padding:13px 20px; background:#faf6ee; font-size:12px; color:#8a8272; font-weight:700; text-transform:uppercase; letter-spacing:1px;">Phone</td>
            <td style="padding:13px 20px; font-size:14px; color:#111111;">${phone || '—'}</td>
          </tr>
        </table>
      </div>
      <div class="eb-footer-pad" style="background:#111111; padding:22px 24px; text-align:center;">
        <p style="font-size:12px; color:#d4af62; margin:0; font-weight:600; letter-spacing:1px;">EXTREME BEAUTY LASHES &amp; BROWS</p>
      </div>
    </div>
    </body></html>
  `;
  const text = `Booking ${bookingRef} for ${name} has been updated to: ${statusLabel}.\n\nEmail: ${email}\nPhone: ${phone}`;

  try {
    if (t.isBrevoApi) {
      await sendViaBrevoApi({
        to,
        from: process.env.SMTP_FROM || process.env.EMAIL_USER || 'extremebeautyrw.com@gmail.com',
        subject,
        html,
        text,
      });
    } else if (t) {
      await t.sendMail({ from: getFromAddress(), to, subject, html, text });
    } else {
      throw new Error('Email not configured');
    }
    return { delivered: true };
  } catch (e) {
    console.log(`[Booking] Admin status email failed: ${e.message}`);
    return { delivered: false, error: e.message };
  }
}

async function sendManagerInvitationEmail(to, { name, password }) {
  const t = getTransporter();

  if (!t) {
    console.log(`[Manager] Email not configured. Invitation for ${to}`);
    return { delivered: false };
  }

  const subject = 'You are now a manager at Extreme Beauty';
  const loginUrl = getAdminLoginUrl();
  const html = `
    <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">${MOBILE_CSS}</head><body style="margin:0;padding:0;background:#f5f5f5;">
    <div class="eb-wrap" style="font-family:Arial, Helvetica, sans-serif; max-width:600px; margin:auto; background:#ffffff; border:1px solid #e8e1d6; border-radius:14px; overflow:hidden;">
      <div class="eb-header-pad" style="background:linear-gradient(135deg, #b8956a 0%, #d4af62 50%, #c9a067 100%); padding:32px 28px; text-align:center;">
        <p class="eb-header-title" style="font-size:22px; letter-spacing:6px; color:#ffffff; margin:0 0 8px; font-weight:700;">EXTREME <span style="font-weight:300;">BEAUTY</span></p>
        <div style="width:44px; height:2px; background:rgba(255,255,255,0.6); margin:0 auto 10px;"></div>
        <p class="eb-sub-title" style="font-size:11px; letter-spacing:4px; color:rgba(255,255,255,0.85); margin:0; font-weight:600; text-transform:uppercase;">Manager Invitation</p>
      </div>
      <div class="eb-pad" style="padding:34px 36px;">
        <h2 style="font-size:22px; font-weight:700; color:#111111; margin:0 0 10px;">Welcome, ${name || 'there'}! 👋</h2>
        <p style="font-size:14px; color:#555555; line-height:1.7; margin:0 0 22px;">You have been added as a <strong style="color:#b8956a;">manager</strong> for the Extreme Beauty Lashes &amp; Brows website. You now have access to the admin dashboard to manage bookings, services and content.</p>

        <div style="background:#faf6ee; border:1px solid #f0e9dd; border-radius:12px; padding:20px 24px; margin-bottom:24px;">
          <p style="font-size:13px; font-weight:700; color:#b8956a; text-transform:uppercase; letter-spacing:2px; margin:0 0 14px; text-align:center;">Your Sign-in Details</p>
          <table class="eb-detail" style="width:100%; border-collapse:collapse;">
            <tr>
              <td style="padding:10px 14px; border-bottom:1px solid #f0e9dd; font-size:12px; color:#8a8272; width:38%; font-weight:600;">Email</td>
              <td style="padding:10px 14px; border-bottom:1px solid #f0e9dd; font-size:14px; color:#111111; font-weight:600;">${to}</td>
            </tr>
            <tr>
              <td style="padding:10px 14px; font-size:12px; color:#8a8272; font-weight:600;">Password</td>
              <td style="padding:10px 14px; font-size:14px; color:#111111; font-weight:700;">${password}</td>
            </tr>
          </table>
        </div>

        <p style="font-size:13px; color:#777777; line-height:1.7; margin:0 0 10px;">To sign in, go to the admin login page, enter your email and password, then enter the one-time verification code that will be sent to this inbox. For security, please change your password after your first sign-in.</p>
        <div style="text-align:center; margin:22px 0;">
          <a href="${loginUrl}" class="eb-btn" style="display:inline-block; background:linear-gradient(135deg, #b8956a 0%, #d4af62 100%); color:#ffffff; text-decoration:none; font-size:13px; letter-spacing:1px; padding:14px 36px; border-radius:40px; text-transform:uppercase; font-weight:700;">Open Admin Dashboard</a>
        </div>
      </div>
      <div class="eb-footer-pad" style="background:#111111; padding:24px 24px; text-align:center;">
        <p style="font-size:13px; color:#d4af62; margin:0 0 6px; font-weight:700; letter-spacing:2px;">${COMPANY.name}</p>
        <p style="font-size:11px; color:#9a8b6f; margin:0;">${COMPANY.address}</p>
        <p style="font-size:11px; color:#9a8b6f; margin:4px 0 0;">${COMPANY.callNumber} \u00B7 ${COMPANY.email}</p>
      </div>
    </div>
    </body></html>
  `;
  const text = `Hello ${name || 'there'},\n\nYou have been added as a manager for the Extreme Beauty Lashes & Brows website.\n\nYour sign-in details:\nEmail: ${to}\nPassword: ${password}\n\nSign in at: ${loginUrl}\nYou will receive a one-time verification code on the next step after signing in.\n\nFor security, please change your password after your first sign-in.`;

  if (t.isBrevoApi) {
    try {
      await sendViaBrevoApi({
        to,
        from: process.env.SMTP_FROM || process.env.EMAIL_USER || 'extremebeautyrw.com@gmail.com',
        subject,
        html,
        text,
      });
      return { delivered: true };
    } catch (e) {
      console.log(`[Manager] Brevo delivery failed for ${to}: ${e.message}`);
      return { delivered: false, error: e.message };
    }
  }

  if (t.isResend) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${t.apiKey}`,
        },
        body: JSON.stringify({
          from: `${FROM_NAME} <${process.env.RESEND_FROM || process.env.EMAIL_USER || 'onboarding@resend.dev'}>`,
          to,
          subject,
          html,
          text,
          reply_to: process.env.EMAIL_USER || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        console.log(`[Manager] Resend delivery failed for ${to}`);
        return { delivered: false, error: data.message || 'Delivery failed' };
      }
      return { delivered: true };
    } catch (e) {
      console.log(`[Manager] Resend error for ${to}`);
      return { delivered: false, error: e.message };
    }
  }

  try {
    await t.sendMail({
      from: getFromAddress(),
      to,
      subject,
      html,
      text,
    });
    return { delivered: true };
  } catch (e) {
    console.log(`[Manager] delivery failed for ${to}: ${e.message}`);
    return { delivered: false, error: e.message };
  }
}

// ---------------------------------------------------------------------------
// Lash Membership emails
// ---------------------------------------------------------------------------

const escapeHtml = (value) => String(value == null ? '' : value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function getPremiumUrl() {
  const base = (process.env.SITE_URL || 'https://www.extremebeautyrw.com').replace(/\/$/, '');
  return `${base}/membership`;
}

function getBookingUrl() {
  const base = (process.env.SITE_URL || 'https://www.extremebeautyrw.com').replace(/\/$/, '');
  return `${base}/booking`;
}

// Sends through whichever provider is configured. Never throws: returns { delivered, error }.
async function deliverEmail({ to, subject, html, text, tag }) {
  const t = getTransporter();
  if (!to) return { delivered: false, error: 'No recipient' };
  if (!t) {
    console.log(`[${tag}] Email not configured. Skipping "${subject}" to ${to}`);
    return { delivered: false, error: 'Email not configured' };
  }
  try {
    if (t.isBrevoApi) {
      await sendViaBrevoApi({
        to,
        from: process.env.SMTP_FROM || process.env.EMAIL_USER || 'extremebeautyrw.com@gmail.com',
        subject,
        html,
        text,
      });
    } else if (t.isResend) {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t.apiKey}` },
        body: JSON.stringify({
          from: `${FROM_NAME} <${process.env.RESEND_FROM || process.env.EMAIL_USER || 'onboarding@resend.dev'}>`,
          to,
          subject,
          html,
          text,
          reply_to: process.env.EMAIL_USER || undefined,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || `Resend error ${res.status}`);
      }
    } else {
      await t.sendMail({ from: getFromAddress(), to, subject, html, text });
    }
    return { delivered: true };
  } catch (e) {
    console.log(`[${tag}] delivery failed for ${to}: ${e.message}`);
    return { delivered: false, error: e.message };
  }
}

// Branded layout shared by the membership emails. rows: [[label, value, highlight?]]; values are escaped here.
function membershipEmailHtml({ eyebrow, heading, intro, rows = [], bodyHtml = '', cta, footnote = '' }) {
  const rowHtml = rows.map(([label, value, highlight], i) => {
    const border = i < rows.length - 1 ? 'border-bottom:1px solid #f3ede2;' : '';
    return `<tr>
      <td style="padding:13px 20px; ${border} background:#faf6ee; font-size:12px; color:#8a8272; width:38%; font-weight:700; text-transform:uppercase; letter-spacing:1px;">${escapeHtml(label)}</td>
      <td style="padding:13px 20px; ${border} font-size:14px; color:${highlight ? '#b8956a' : '#111111'}; font-weight:${highlight ? 700 : 600};">${escapeHtml(value)}</td>
    </tr>`;
  }).join('');
  return `
    <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">${MOBILE_CSS}</head><body style="margin:0;padding:0;background:#f5f5f5;">
    <div class="eb-wrap" style="font-family:Arial, Helvetica, sans-serif; max-width:600px; margin:auto; background:#ffffff; border:1px solid #e8e1d6; border-radius:14px; overflow:hidden;">
      <div class="eb-header-pad" style="background:#111111; padding:32px 28px; text-align:center;">
        <p class="eb-header-title" style="font-size:22px; letter-spacing:6px; color:#ffffff; margin:0 0 8px; font-weight:700;">EXTREME <span style="font-weight:300;">BEAUTY</span></p>
        <div style="width:44px; height:2px; background:#b8956a; margin:0 auto 10px;"></div>
        <p class="eb-sub-title" style="font-size:11px; letter-spacing:4px; color:#d4b896; margin:0; font-weight:600; text-transform:uppercase;">${escapeHtml(eyebrow)}</p>
      </div>
      <div class="eb-pad" style="padding:32px 36px;">
        <h2 style="font-size:21px; font-weight:700; color:#111111; margin:0 0 10px;">${escapeHtml(heading)}</h2>
        <p style="font-size:14px; color:#555555; line-height:1.7; margin:0 0 22px;">${intro}</p>
        ${rows.length ? `<table class="eb-detail" style="width:100%; border-collapse:collapse; border:1px solid #f0e9dd; border-radius:10px;">${rowHtml}</table>` : ''}
        ${bodyHtml}
        ${cta ? `<div style="text-align:center; margin:26px 0 6px;"><a href="${cta.href}" class="eb-btn" style="display:inline-block; background:#b8956a; color:#ffffff; text-decoration:none; font-size:13px; letter-spacing:1px; padding:14px 34px; border-radius:40px; text-transform:uppercase; font-weight:700;">${escapeHtml(cta.label)}</a></div>` : ''}
        ${footnote}
      </div>
      <div class="eb-footer-pad" style="background:#111111; padding:22px 24px; text-align:center;">
        <p style="font-size:13px; color:#d4b896; margin:0 0 6px; font-weight:700; letter-spacing:2px;">${COMPANY.name}</p>
        <p style="font-size:11px; color:#9a8b6f; margin:0;">${COMPANY.address}</p>
        <p style="font-size:11px; color:#9a8b6f; margin:4px 0 0;">${COMPANY.callNumber} · WhatsApp ${COMPANY.whatsappNumber}</p>
      </div>
    </div>
    </body></html>`;
}

const fmtRwf = (n) => `RWF ${Number(n || 0).toLocaleString('en-US')}`;
const fmtDay = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

// To the applicant, right after they apply.
const privateLinkNote = (url) => (url
  ? `<p style="font-size:12px; color:#999999; line-height:1.6; margin:18px 0 0; text-align:center;">This link is private to you: please do not share it.</p>`
  : '');

async function sendPremiumApplicationReceived(to, { name, planLabel, price, statusUrl }) {
  const first = String(name || '').trim().split(/\s+/)[0] || 'there';
  const subject = 'We received your Lash Membership application';
  const html = membershipEmailHtml({
    eyebrow: 'Lash Membership',
    heading: `Thank you, ${first}!`,
    intro: 'Your Lash Membership application has been received. Its status is <strong>pending</strong> until your advance payment is confirmed. Our team will call you within 24 hours to confirm your plan and arrange the payment.',
    rows: [['Plan', planLabel, true], ['Amount (paid in advance)', fmtRwf(price)], ['Status', 'Pending · not paid yet']],
    bodyHtml: `<p style="font-size:13px; color:#777777; line-height:1.7; margin:22px 0 0;">Your membership starts on the day your payment is confirmed. You can follow your application, and later your membership and receipts, on your private membership page.</p>`,
    cta: { href: statusUrl || getPremiumUrl(), label: statusUrl ? 'View my membership page' : 'View membership details' },
    footnote: privateLinkNote(statusUrl),
  });
  const text = `Hello ${first},\n\nYour Lash Membership application has been received.\nPlan: ${planLabel}\nAmount (paid in advance): ${fmtRwf(price)}\nStatus: Pending (not paid yet)\n\nWe will call you within 24 hours to confirm your plan and arrange payment. Your membership starts on the day your payment is confirmed.\n${statusUrl ? `\nYour private membership page: ${statusUrl}\n` : ''}\n${COMPANY.name}\n${COMPANY.callNumber}`;
  return deliverEmail({ to, subject, html, text, tag: 'Premium' });
}

// To the studio, when someone applies.
async function sendAdminPremiumApplication({ name, email, phone, planLabel, price, preferredStart, paymentPreference, message }) {
  const to = process.env.ADMIN_EMAIL || process.env.SMTP_FROM || process.env.EMAIL_USER;
  if (!to) return { delivered: false, error: 'No admin email configured' };
  const base = (process.env.SITE_URL || 'https://www.extremebeautyrw.com').replace(/\/$/, '');
  const subject = `New Lash Membership application — ${planLabel}`;
  const html = membershipEmailHtml({
    eyebrow: 'Studio Notification',
    heading: 'New membership application',
    intro: 'Someone has applied for the Lash Membership. Call them to confirm the plan and collect the advance payment.',
    rows: [
      ['Name', name],
      ['Plan', planLabel, true],
      ['Amount due', fmtRwf(price), true],
      ['Phone', phone || '—'],
      ['Email', email],
      ['Preferred start', preferredStart ? fmtDay(preferredStart) : 'As soon as possible'],
      ['Wants to pay by', paymentPreference || '—'],
      ['Message', message || '—'],
    ],
    cta: { href: `${base}/admin/membership`, label: 'Open Lash Membership' },
  });
  const text = `New Lash Membership application\n\nName: ${name}\nPlan: ${planLabel}\nAmount due: ${fmtRwf(price)}\nPhone: ${phone || '-'}\nEmail: ${email}\nPreferred start: ${preferredStart ? fmtDay(preferredStart) : 'ASAP'}\nPay by: ${paymentPreference || '-'}\nMessage: ${message || '-'}`;
  return deliverEmail({ to, subject, html, text, tag: 'Premium' });
}

// To the studio, when a client sends a review or a suggestion from the home page.
async function sendAdminFeedback({ kind, name, contact, service, rating, message }) {
  const to = process.env.ADMIN_EMAIL || process.env.SMTP_FROM || process.env.EMAIL_USER;
  if (!to) return { delivered: false, error: 'No admin email configured' };
  const base = (process.env.SITE_URL || 'https://www.extremebeautyrw.com').replace(/\/$/, '');
  const isReview = kind === 'review';
  const stars = isReview ? `${'\u2605'.repeat(rating)}${'\u2606'.repeat(5 - rating)} (${rating}/5)` : '';
  const subject = isReview ? `New review ${stars} from ${name}` : `New suggestion${name ? ` from ${name}` : ''}`;
  const rows = isReview
    ? [['Name', name], ['Rating', stars, true], ['Service', service || '—'], ['Review', message]]
    : [['Name', name || 'Anonymous'], ['Phone or email', contact || '—'], ['Suggestion', message]];
  const html = membershipEmailHtml({
    eyebrow: 'Studio Notification',
    heading: isReview ? 'New client review' : 'New suggestion',
    intro: isReview
      ? 'A client left a review on the website. It is <strong>not shown</strong> until you publish it in the admin panel.'
      : 'A client used the suggestion box on the website. Suggestions are only visible to the team.',
    rows,
    cta: { href: `${base}/admin/feedback${isReview ? '' : '?tab=suggestions'}`, label: isReview ? 'Check and publish' : 'Open suggestions' },
  });
  const text = rows.map(([label, value]) => `${label}: ${value}`).join('\n');
  return deliverEmail({ to, subject, html, text, tag: 'Feedback' });
}

// To the member, when the studio records a payment (first activation or renewal).
async function sendPremiumActivated(to, { name, planLabel, membershipRef, startDate, endDate, amount, renewal, statusUrl }) {
  const first = String(name || '').trim().split(/\s+/)[0] || 'there';
  const subject = renewal ? 'Your Lash Membership has been renewed' : 'Welcome to the Lash Membership!';
  const html = membershipEmailHtml({
    eyebrow: renewal ? 'Membership Renewed' : 'Membership Active',
    heading: renewal ? `Thank you for renewing, ${first}!` : `Welcome, ${first}!`,
    intro: renewal
      ? 'We have received your payment and extended your Lash Membership.'
      : 'We have received your payment. Your Lash Membership is now active. Enjoy unlimited lash appointments and priority booking.',
    rows: [
      ['Member number', membershipRef, true],
      ['Plan', planLabel],
      ['Valid from', fmtDay(startDate)],
      ['Valid until', fmtDay(endDate), true],
      ['Amount paid', fmtRwf(amount)],
    ],
    bodyHtml: `<p style="font-size:13px; color:#777777; line-height:1.7; margin:22px 0 0;">Book online with this email address (<strong>${escapeHtml(to)}</strong>) you registered, and your appointment is recognised as a member booking and given priority. You can also message us on WhatsApp at ${COMPANY.whatsappNumber}.</p>`,
    cta: { href: getBookingUrl(), label: 'Book your lash appointment' },
    footnote: statusUrl
      ? `<p style="font-size:13px; color:#777777; line-height:1.7; margin:18px 0 0; text-align:center;">Your membership card, validity and payment receipts are on <a href="${statusUrl}" style="color:#b8956a; font-weight:700;">your private membership page</a>.</p>${privateLinkNote(statusUrl)}`
      : '',
  });
  const text = `Hello ${first},\n\n${renewal ? 'Your Lash Membership has been renewed.' : 'Your Lash Membership is now active.'}\n\nMember number: ${membershipRef}\nPlan: ${planLabel}\nValid from: ${fmtDay(startDate)}\nValid until: ${fmtDay(endDate)}\nAmount paid: ${fmtRwf(amount)}\n\nBook with this email or your registered phone number and you will be recognised as a member: ${getBookingUrl()}\n${statusUrl ? `\nYour private membership page and receipts: ${statusUrl}\n` : ''}\n${COMPANY.name}`;
  return deliverEmail({ to, subject, html, text, tag: 'Premium' });
}

// To the client, when the studio rejects an application or cancels a membership.
async function sendPremiumClosed(to, { name, planLabel, reason, cancelled, statusUrl }) {
  const first = String(name || '').trim().split(/\s+/)[0] || 'there';
  const subject = cancelled ? 'Your Lash Membership has been cancelled' : 'About your Lash Membership application';
  const intro = cancelled
    ? 'Your Lash Membership has been cancelled. Your bookings will no longer be treated as member bookings.'
    : 'Thank you for your interest in the Lash Membership. Unfortunately we are not able to accept your application at this time.';
  const html = membershipEmailHtml({
    eyebrow: 'Lash Membership',
    heading: `Hello ${first},`,
    intro,
    rows: [['Plan', planLabel], ['Status', cancelled ? 'Cancelled' : 'Not accepted'], ...(reason ? [['Reason', reason]] : [])],
    bodyHtml: `<p style="font-size:13px; color:#777777; line-height:1.7; margin:22px 0 0;">If you have any question, or think this is a mistake, please call us on ${COMPANY.callNumber} or WhatsApp ${COMPANY.whatsappNumber}. You are always welcome to book any of our services.</p>`,
    cta: { href: statusUrl || getBookingUrl(), label: statusUrl ? 'View my membership page' : 'Book an appointment' },
    footnote: privateLinkNote(statusUrl),
  });
  const text = `Hello ${first},\n\n${intro}\nPlan: ${planLabel}${reason ? `\nReason: ${reason}` : ''}\n\nQuestions? Call ${COMPANY.callNumber} or WhatsApp ${COMPANY.whatsappNumber}.${statusUrl ? `\n\nYour membership page: ${statusUrl}` : ''}\n\n${COMPANY.name}`;
  return deliverEmail({ to, subject, html, text, tag: 'Premium' });
}

// To a client who asks for the link to their private membership page again.
async function sendPremiumStatusLink(to, { name, url }) {
  const first = String(name || '').trim().split(/\s+/)[0] || 'there';
  const subject = 'Your Lash Membership page link';
  const html = membershipEmailHtml({
    eyebrow: 'Lash Membership',
    heading: 'Your private membership page',
    intro: `Hello ${first}, here is your private link to view your membership status, card and payment receipts.`,
    cta: { href: url, label: 'Open my membership page' },
    footnote: privateLinkNote(url),
  });
  const text = `Hello ${first},\n\nYour private Lash Membership page:\n${url}\n\nPlease keep this link private.\n\n${COMPANY.name}`;
  return deliverEmail({ to, subject, html, text, tag: 'Premium' });
}

async function sendLoyaltyCardWelcome(to, { name, membershipId, cardUrl, joinUrl }) {
  const first = String(name || '').trim().split(/\s+/)[0] || 'there';
  const subject = 'Your Extreme Beauty Royal Card is ready';
  const safeJoin = joinUrl || `${(process.env.SITE_URL || 'https://www.extremebeautyrw.com').replace(/\/$/, '')}/join-rewards`;
  const html = membershipEmailHtml({
    eyebrow: 'Royal Card Loyalty',
    heading: `Welcome, ${first}!`,
    intro: 'Your Royal Card is ready. Show your QR code at each visit. <strong>Visit 3 times and your 4th visit is free.</strong>',
    rows: [
      ['Member name', name || first],
      ['Membership ID', membershipId || '-', true],
      ['Reward', '3 visits = 4th service free'],
    ],
    bodyHtml: `<p style="font-size:13px; color:#777777; line-height:1.7; margin:22px 0 0;">Keep this email for your records. You can view your card anytime using this email address.</p>`,
    cta: { href: cardUrl || safeJoin, label: 'View my Royal Card' },
    footnote: `<p style="font-size:12px; color:#999999; line-height:1.6; margin:18px 0 0; text-align:center;">Share the Royal Card join link with a friend: <a href="${safeJoin}" style="color:#b8956a;">${safeJoin}</a></p>`,
  });
  const text = `Hello ${first},\n\nYour Extreme Beauty Royal Card is ready.\nMembership ID: ${membershipId || '-'}\nReward: Visit 3 times and your 4th visit is free.\n\nView your card: ${cardUrl || safeJoin}\nShare/join link: ${safeJoin}\n\n${COMPANY.name}\n${COMPANY.callNumber}`;
  return deliverEmail({ to, subject, html, text, tag: 'Loyalty' });
}

async function sendLoyaltyVisitRecorded(to, { name, service, stamps, freeRewards, rewardEarned, cardUrl }) {
  const first = String(name || '').trim().split(/\s+/)[0] || 'there';
  const safeCard = cardUrl || `${(process.env.SITE_URL || 'https://www.extremebeautyrw.com').replace(/\/$/, '')}/login-rewards`;
  const subject = rewardEarned ? 'Your 4th visit is FREE — Royal Card reward unlocked' : 'Your Royal Card visit was recorded';
  const intro = rewardEarned
    ? 'Great news! Your 3rd visit is complete and your <strong>4th visit is FREE</strong>. Show your QR code on your next visit to redeem it.'
    : `Your visit was recorded. You now have <strong>${stamps}/3 stamps</strong> toward your free 4th visit.`;
  const html = membershipEmailHtml({
    eyebrow: 'Royal Card Loyalty',
    heading: rewardEarned ? `Reward unlocked, ${first}!` : `Visit recorded, ${first}`,
    intro,
    rows: [
      ['Service', service || 'Visit'],
      ['Stamps', `${stamps}/3`, !rewardEarned],
      ['Free rewards available', String(freeRewards ?? 0), rewardEarned],
    ],
    cta: { href: safeCard, label: 'View my Royal Card' },
  });
  const text = `Hello ${first},\n\n${rewardEarned ? 'Your 3rd visit is complete and your 4th visit is FREE.' : `Your visit was recorded. Stamps: ${stamps}/3.`}\nService: ${service || 'Visit'}\nFree rewards available: ${freeRewards ?? 0}\n\nView your card: ${safeCard}\n\n${COMPANY.name}`;
  return deliverEmail({ to, subject, html, text, tag: 'Loyalty' });
}

async function sendLoyaltyRewardRedeemed(to, { name, service, freeRewards, cardUrl }) {
  const first = String(name || '').trim().split(/\s+/)[0] || 'there';
  const safeCard = cardUrl || `${(process.env.SITE_URL || 'https://www.extremebeautyrw.com').replace(/\/$/, '')}/login-rewards`;
  const subject = 'Your Royal Card free service was redeemed';
  const html = membershipEmailHtml({
    eyebrow: 'Royal Card Loyalty',
    heading: `Enjoy your free service, ${first}!`,
    intro: 'Your free Royal Card service has been redeemed. A new stamp cycle has started — visit 3 times to earn your next free 4th visit.',
    rows: [
      ['Redeemed service', service || 'Free service'],
      ['Free rewards remaining', String(freeRewards ?? 0)],
      ['Next reward', '3 visits = 4th free'],
    ],
    cta: { href: safeCard, label: 'View my Royal Card' },
  });
  const text = `Hello ${first},\n\nYour free Royal Card service was redeemed.\nService: ${service || 'Free service'}\nFree rewards remaining: ${freeRewards ?? 0}\n\nView your card: ${safeCard}\n\n${COMPANY.name}`;
  return deliverEmail({ to, subject, html, text, tag: 'Loyalty' });
}

async function sendLoyaltyStatusUpdate(to, { name, status, cardUrl }) {
  const first = String(name || '').trim().split(/\s+/)[0] || 'there';
  const safeCard = cardUrl || `${(process.env.SITE_URL || 'https://www.extremebeautyrw.com').replace(/\/$/, '')}/login-rewards`;
  const active = status === 'active';
  const subject = active ? 'Your Royal Card is active again' : 'Your Royal Card status was updated';
  const html = membershipEmailHtml({
    eyebrow: 'Royal Card Loyalty',
    heading: active ? `Your card is active, ${first}` : `Card status update, ${first}`,
    intro: active
      ? 'Your Royal Card is active again. You can continue collecting stamps and rewards at Extreme Beauty.'
      : 'Your Royal Card has been suspended. If you think this is a mistake, please contact Extreme Beauty.',
    rows: [['Membership status', active ? 'Active' : 'Suspended', active]],
    cta: { href: safeCard, label: 'View my Royal Card' },
  });
  const text = `Hello ${first},\n\nYour Royal Card status is now: ${active ? 'Active' : 'Suspended'}.\n\nView your card: ${safeCard}\n\n${COMPANY.name}`;
  return deliverEmail({ to, subject, html, text, tag: 'Loyalty' });
}

async function sendLoyaltyAccountDeleted(to, { name, membershipId, visitCount, rewardsRedeemed }) {
  const first = String(name || '').trim().split(/\s+/)[0] || 'there';
  const joinUrl = `${(process.env.SITE_URL || 'https://www.extremebeautyrw.com').replace(/\/$/, '')}/join-rewards`;
  const subject = 'Your Royal Card account was deleted';
  const html = membershipEmailHtml({
    eyebrow: 'Royal Card Loyalty',
    heading: `Account deleted, ${first}`,
    intro: 'Your Extreme Beauty Royal Card account has been deleted by our team. This email is your record of the account activity.',
    rows: [
      ['Membership ID', membershipId || '-'],
      ['Total visits recorded', String(visitCount ?? 0)],
      ['Rewards redeemed', String(rewardsRedeemed ?? 0)],
      ['Status', 'Deleted'],
    ],
    bodyHtml: `<p style="font-size:13px; color:#777777; line-height:1.7; margin:22px 0 0;">If this was a mistake or you want a new card, you can join again anytime.</p>`,
    cta: { href: joinUrl, label: 'Create a new Royal Card' },
  });
  const text = `Hello ${first},\n\nYour Extreme Beauty Royal Card account was deleted.\nMembership ID: ${membershipId || '-'}\nTotal visits: ${visitCount ?? 0}\nRewards redeemed: ${rewardsRedeemed ?? 0}\n\nIf this was a mistake, you can join again: ${joinUrl}\n\n${COMPANY.name}`;
  return deliverEmail({ to, subject, html, text, tag: 'Loyalty' });
}

module.exports = {
  sendAdminFeedback,
  sendPremiumApplicationReceived,
  sendAdminPremiumApplication,
  sendPremiumActivated,
  sendPremiumClosed,
  sendPremiumStatusLink,
  sendLoyaltyCardWelcome,
  sendLoyaltyVisitRecorded,
  sendLoyaltyRewardRedeemed,
  sendLoyaltyStatusUpdate,
  sendLoyaltyAccountDeleted,
  sendOtpEmail,
  sendReplyEmail,
  sendBookingConfirmation,
  sendBookingStatusUpdate,
  sendAdminNewBooking,
  sendAdminStatusUpdate,
  sendManagerInvitationEmail,
  getTransporter,
};