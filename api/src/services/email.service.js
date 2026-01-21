/**
 * Email Service
 * Handles sending emails for password reset and account activation
 */

const nodemailer = require('nodemailer');

// Create transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

/**
 * Send email
 */
async function sendEmail({ to, subject, html, text }) {
  const transporter = createTransporter();

  const orgName = process.env.ORG_NAME || 'Masjid Platform';
  const emailFrom = process.env.EMAIL_FROM || `${orgName} <noreply@example.com>`;
  const mailOptions = {
    from: emailFrom,
    to,
    subject,
    html,
    text: text || html.replace(/<[^>]*>/g, ''),
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Email send error:', error);
    // In development, log the email content instead of failing
    if (process.env.NODE_ENV === 'development') {
      console.log('=== DEV EMAIL (not sent) ===');
      console.log('To:', to);
      console.log('Subject:', subject);
      console.log('Content:', text || html);
      console.log('============================');
      return { success: true, messageId: 'dev-mode', dev: true };
    }
    throw error;
  }
}

/**
 * Send password reset email
 */
async function sendPasswordResetEmail({ email, username, token }) {
  const appUrl = process.env.APP_URL || 'http://localhost:3001';
  const mobileScheme = process.env.MOBILE_SCHEME || 'app';
  const orgName = process.env.ORG_NAME || 'Masjid Platform';
  const orgTagline = process.env.ORG_TAGLINE || '';
  const orgAddress = process.env.ORG_ADDRESS || '';

  // Web reset link (for API verification)
  const webResetLink = `${appUrl}/api/auth/reset-password?token=${token}`;
  // Mobile deep link
  const mobileResetLink = `${mobileScheme}://reset-password?token=${token}`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your Password</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; margin-bottom: 30px;">
    <h1 style="color: #0073e6; margin: 0;">${orgName}</h1>
    ${orgTagline ? `<p style="color: #666; margin: 5px 0;">${orgTagline}</p>` : ''}
  </div>

  <div style="background: #f8f9fa; border-radius: 12px; padding: 30px; margin-bottom: 20px;">
    <h2 style="margin-top: 0; color: #1a1a1a;">Reset Your Password</h2>
    <p>Hi ${username || 'there'},</p>
    <p>We received a request to reset your password. Click the button below to create a new password:</p>

    <div style="text-align: center; margin: 30px 0;">
      <a href="${mobileResetLink}" style="display: inline-block; background: #0073e6; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600;">Reset Password</a>
    </div>

    <p style="font-size: 14px; color: #666;">If the button doesn't work, copy and paste this link into your browser:</p>
    <p style="font-size: 12px; color: #888; word-break: break-all;">${mobileResetLink}</p>

    <p style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0; font-size: 14px; color: #666;">
      <strong>This link will expire in 1 hour.</strong><br>
      If you didn't request a password reset, you can safely ignore this email.
    </p>
  </div>

  <div style="text-align: center; font-size: 12px; color: #888;">
    <p>&copy; ${new Date().getFullYear()} ${orgName}. All rights reserved.</p>
    ${orgAddress ? `<p>${orgAddress}</p>` : ''}
  </div>
</body>
</html>
  `;

  return sendEmail({
    to: email,
    subject: `Reset Your ${orgName} Password`,
    html,
  });
}

/**
 * Send account activation email
 */
async function sendActivationEmail({ email, username, token }) {
  const appUrl = process.env.APP_URL || 'http://localhost:3001';
  const mobileScheme = process.env.MOBILE_SCHEME || 'app';
  const orgName = process.env.ORG_NAME || 'Masjid Platform';
  const orgTagline = process.env.ORG_TAGLINE || '';
  const orgAddress = process.env.ORG_ADDRESS || '';

  // Web activation link
  const webActivationLink = `${appUrl}/api/auth/activate?token=${token}`;
  // Mobile deep link
  const mobileActivationLink = `${mobileScheme}://activate?token=${token}`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Activate Your Account</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; margin-bottom: 30px;">
    <h1 style="color: #0073e6; margin: 0;">${orgName}</h1>
    ${orgTagline ? `<p style="color: #666; margin: 5px 0;">${orgTagline}</p>` : ''}
  </div>

  <div style="background: #f8f9fa; border-radius: 12px; padding: 30px; margin-bottom: 20px;">
    <h2 style="margin-top: 0; color: #1a1a1a;">Welcome to ${orgName}!</h2>
    <p>Assalamu Alaikum ${username || 'there'},</p>
    <p>Thank you for registering with ${orgName}. Please click the button below to activate your account:</p>

    <div style="text-align: center; margin: 30px 0;">
      <a href="${mobileActivationLink}" style="display: inline-block; background: #4caf50; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600;">Activate Account</a>
    </div>

    <p style="font-size: 14px; color: #666;">If the button doesn't work, copy and paste this link into your browser:</p>
    <p style="font-size: 12px; color: #888; word-break: break-all;">${mobileActivationLink}</p>

    <p style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0; font-size: 14px; color: #666;">
      <strong>This link will expire in 24 hours.</strong><br>
      If you didn't create an account, you can safely ignore this email.
    </p>
  </div>

  <div style="text-align: center; font-size: 12px; color: #888;">
    <p>&copy; ${new Date().getFullYear()} ${orgName}. All rights reserved.</p>
    ${orgAddress ? `<p>${orgAddress}</p>` : ''}
  </div>
</body>
</html>
  `;

  return sendEmail({
    to: email,
    subject: `Activate Your ${orgName} Account`,
    html,
  });
}

/**
 * Send welcome email after activation
 */
async function sendWelcomeEmail({ email, username }) {
  const orgName = process.env.ORG_NAME || 'Masjid Platform';
  const orgTagline = process.env.ORG_TAGLINE || '';
  const orgAddress = process.env.ORG_ADDRESS || '';

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to ${orgName}</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; margin-bottom: 30px;">
    <h1 style="color: #0073e6; margin: 0;">${orgName}</h1>
    ${orgTagline ? `<p style="color: #666; margin: 5px 0;">${orgTagline}</p>` : ''}
  </div>

  <div style="background: #e8f5e9; border-radius: 12px; padding: 30px; margin-bottom: 20px;">
    <h2 style="margin-top: 0; color: #2e7d32;">Account Activated!</h2>
    <p>Assalamu Alaikum ${username || 'there'},</p>
    <p>Your ${orgName} account has been successfully activated. You can now:</p>

    <ul style="margin: 20px 0; padding-left: 20px;">
      <li>Register for events and activities</li>
      <li>View prayer times</li>
      <li>Make donations</li>
      <li>Volunteer for community service</li>
      <li>Stay updated with announcements</li>
    </ul>

    <p>We're excited to have you as part of our community!</p>

    <p style="margin-top: 20px;">
      <strong>Jazak Allah Khair,</strong><br>
      The ${orgName} Team
    </p>
  </div>

  <div style="text-align: center; font-size: 12px; color: #888;">
    <p>&copy; ${new Date().getFullYear()} ${orgName}. All rights reserved.</p>
    ${orgAddress ? `<p>${orgAddress}</p>` : ''}
  </div>
</body>
</html>
  `;

  return sendEmail({
    to: email,
    subject: `Welcome to ${orgName} - Account Activated`,
    html,
  });
}

/**
 * Send new event notification email
 */
async function sendNewEventEmail({ email, username, event }) {
  const appUrl = process.env.APP_URL || 'http://localhost:3001';
  const mobileScheme = process.env.MOBILE_SCHEME || 'app';
  const orgName = process.env.ORG_NAME || 'Masjid Platform';
  const orgTagline = process.env.ORG_TAGLINE || '';
  const orgAddress = process.env.ORG_ADDRESS || '';
  const eventLink = `${mobileScheme}://event/${event.id}`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>New Event at ${orgName}</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; margin-bottom: 30px;">
    <h1 style="color: #1a5f2a; margin: 0;">${orgName}</h1>
    ${orgTagline ? `<p style="color: #666; margin: 5px 0;">${orgTagline}</p>` : ''}
  </div>

  <div style="background: #f8f9fa; border-radius: 12px; padding: 30px; margin-bottom: 20px;">
    <h2 style="margin-top: 0; color: #1a5f2a;">New Event: ${event.title}</h2>
    <p>Assalamu Alaikum ${username || 'there'},</p>
    <p>We're excited to announce a new event!</p>

    <div style="background: white; border-radius: 8px; padding: 20px; margin: 20px 0; border-left: 4px solid #1a5f2a;">
      <h3 style="margin: 0 0 10px 0; color: #1a5f2a;">${event.title}</h3>
      ${event.date ? `<p style="margin: 5px 0; color: #666;"><strong>Date:</strong> ${event.date}</p>` : ''}
      ${event.location ? `<p style="margin: 5px 0; color: #666;"><strong>Location:</strong> ${event.location}</p>` : ''}
      ${event.description ? `<p style="margin: 10px 0; color: #444;">${event.description.substring(0, 200)}${event.description.length > 200 ? '...' : ''}</p>` : ''}
    </div>

    <div style="text-align: center; margin: 30px 0;">
      <a href="${eventLink}" style="display: inline-block; background: #1a5f2a; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600;">View Event Details</a>
    </div>

    <p style="font-size: 14px; color: #666;">Don't miss out - register early to secure your spot!</p>
  </div>

  <div style="text-align: center; font-size: 12px; color: #888;">
    <p>You received this email because you have event notifications enabled.</p>
    <p>&copy; ${new Date().getFullYear()} ${orgName}. All rights reserved.</p>
    ${orgAddress ? `<p>${orgAddress}</p>` : ''}
  </div>
</body>
</html>
  `;

  return sendEmail({
    to: email,
    subject: `New Event: ${event.title}`,
    html,
  });
}

/**
 * Send announcement notification email
 */
async function sendAnnouncementEmail({ email, username, announcement }) {
  const orgName = process.env.ORG_NAME || 'Masjid Platform';
  const orgTagline = process.env.ORG_TAGLINE || '';
  const orgAddress = process.env.ORG_ADDRESS || '';

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Announcement from ${orgName}</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; margin-bottom: 30px;">
    <h1 style="color: #1a5f2a; margin: 0;">${orgName}</h1>
    ${orgTagline ? `<p style="color: #666; margin: 5px 0;">${orgTagline}</p>` : ''}
  </div>

  <div style="background: #fff3cd; border-radius: 12px; padding: 30px; margin-bottom: 20px; border: 1px solid #ffc107;">
    <h2 style="margin-top: 0; color: #856404;">${announcement.title}</h2>
    <p>Assalamu Alaikum ${username || 'there'},</p>

    <div style="background: white; border-radius: 8px; padding: 20px; margin: 20px 0;">
      <p style="margin: 0; color: #333; white-space: pre-line;">${announcement.message}</p>
    </div>

    <p style="margin-top: 20px; font-size: 14px; color: #666;">
      <strong>Jazak Allah Khair,</strong><br>
      The ${orgName} Team
    </p>
  </div>

  <div style="text-align: center; font-size: 12px; color: #888;">
    <p>You received this email because you have announcement notifications enabled.</p>
    <p>&copy; ${new Date().getFullYear()} ${orgName}. All rights reserved.</p>
    ${orgAddress ? `<p>${orgAddress}</p>` : ''}
  </div>
</body>
</html>
  `;

  return sendEmail({
    to: email,
    subject: `${orgName} Announcement: ${announcement.title}`,
    html,
  });
}

/**
 * Send event registration confirmation email
 */
async function sendRegistrationConfirmationEmail({ email, username, event, registration }) {
  const mobileScheme = process.env.MOBILE_SCHEME || 'app';
  const orgName = process.env.ORG_NAME || 'Masjid Platform';
  const orgTagline = process.env.ORG_TAGLINE || '';
  const orgAddress = process.env.ORG_ADDRESS || '';
  const ticketLink = registration.ticketId ? `${mobileScheme}://ticket/${registration.ticketId}` : '';

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Registration Confirmed</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; margin-bottom: 30px;">
    <h1 style="color: #1a5f2a; margin: 0;">${orgName}</h1>
    ${orgTagline ? `<p style="color: #666; margin: 5px 0;">${orgTagline}</p>` : ''}
  </div>

  <div style="background: #d4edda; border-radius: 12px; padding: 30px; margin-bottom: 20px; border: 1px solid #28a745;">
    <div style="text-align: center; margin-bottom: 20px;">
      <span style="font-size: 48px;">✓</span>
    </div>
    <h2 style="margin-top: 0; color: #155724; text-align: center;">Registration Confirmed!</h2>
    <p>Assalamu Alaikum ${username || 'there'},</p>
    <p>Your registration for the following event has been confirmed:</p>

    <div style="background: white; border-radius: 8px; padding: 20px; margin: 20px 0;">
      <h3 style="margin: 0 0 10px 0; color: #1a5f2a;">${event.title}</h3>
      ${event.date ? `<p style="margin: 5px 0; color: #666;"><strong>Date:</strong> ${event.date}</p>` : ''}
      ${event.location ? `<p style="margin: 5px 0; color: #666;"><strong>Location:</strong> ${event.location}</p>` : ''}
      ${registration.attendees ? `<p style="margin: 5px 0; color: #666;"><strong>Attendees:</strong> ${registration.attendees}</p>` : ''}
    </div>

    ${ticketLink ? `
    <div style="text-align: center; margin: 30px 0;">
      <a href="${ticketLink}" style="display: inline-block; background: #1a5f2a; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600;">View Your Ticket</a>
    </div>
    <p style="font-size: 14px; color: #666; text-align: center;">Please present your ticket QR code at the event entrance.</p>
    ` : ''}
  </div>

  <div style="text-align: center; font-size: 12px; color: #888;">
    <p>&copy; ${new Date().getFullYear()} ${orgName}. All rights reserved.</p>
    ${orgAddress ? `<p>${orgAddress}</p>` : ''}
  </div>
</body>
</html>
  `;

  return sendEmail({
    to: email,
    subject: `Registration Confirmed: ${event.title}`,
    html,
  });
}

module.exports = {
  sendEmail,
  sendPasswordResetEmail,
  sendActivationEmail,
  sendWelcomeEmail,
  sendNewEventEmail,
  sendAnnouncementEmail,
  sendRegistrationConfirmationEmail,
};
