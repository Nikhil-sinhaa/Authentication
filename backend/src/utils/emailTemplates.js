/**
 * Professional HTML email templates for OTP emails.
 * Returns { subject, html } objects.
 */

const baseWrapper = (content) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>Authentication Code</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #f3f4f6; font-family: 'Segoe UI', Arial, sans-serif; }
    .wrapper { max-width: 520px; margin: 40px auto; background: #ffffff;
               border-radius: 12px; overflow: hidden;
               box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
    .header  { background: linear-gradient(135deg, #6366f1, #8b5cf6);
               padding: 36px 40px; text-align: center; }
    .header h1 { color: #ffffff; font-size: 22px; font-weight: 700;
                 letter-spacing: 0.5px; margin-top: 12px; }
    .header .icon { font-size: 40px; }
    .body    { padding: 36px 40px; }
    .body p  { color: #374151; font-size: 15px; line-height: 1.7; margin-bottom: 16px; }
    .otp-box { background: #f5f3ff; border: 2px dashed #8b5cf6;
               border-radius: 10px; padding: 24px; text-align: center;
               margin: 24px 0; }
    .otp-code { font-size: 42px; font-weight: 800; letter-spacing: 10px;
                color: #6366f1; font-family: 'Courier New', monospace; }
    .expiry  { color: #6b7280; font-size: 13px; margin-top: 8px; }
    .warning { background: #fef3c7; border-left: 4px solid #f59e0b;
               border-radius: 6px; padding: 12px 16px; 
               color: #92400e; font-size: 13px; margin-top: 16px; }
    .footer  { background: #f9fafb; padding: 20px 40px; text-align: center;
               color: #9ca3af; font-size: 12px; border-top: 1px solid #e5e7eb; }
    .footer a { color: #6366f1; text-decoration: none; }
  </style>
</head>
<body>
  <div class="wrapper">
    ${content}
    <div class="footer">
      <p>© ${new Date().getFullYear()} Auth System · All rights reserved</p>
      <p style="margin-top:6px;">If you did not request this, you can safely ignore this email.</p>
    </div>
  </div>
</body>
</html>
`;

/**
 * Signup / Email Verification OTP template.
 * @param {string} name - User's display name
 * @param {string} otp  - Plain 6-digit OTP
 * @returns {{ subject: string, html: string }}
 */
export const signupOtpTemplate = (name, otp) => ({
  subject: '🔐 Verify Your Email – Auth System',
  html: baseWrapper(`
    <div class="header">
      <div class="icon">✉️</div>
      <h1>Verify Your Email</h1>
    </div>
    <div class="body">
      <p>Hi <strong>${name}</strong>,</p>
      <p>Welcome! To complete your registration, please use the verification code below:</p>
      <div class="otp-box">
        <div class="otp-code">${otp}</div>
        <div class="expiry">⏱ Expires in <strong>10 minutes</strong></div>
      </div>
      <p>Enter this code on the verification page to activate your account.</p>
      <div class="warning">
        ⚠️ <strong>Never share this code</strong> with anyone. Our team will never ask for it.
      </div>
    </div>
  `),
});

/**
 * Forgot Password OTP template.
 * @param {string} name - User's display name
 * @param {string} otp  - Plain 6-digit OTP
 * @returns {{ subject: string, html: string }}
 */
export const forgotPasswordOtpTemplate = (name, otp) => ({
  subject: '🔑 Reset Your Password – Auth System',
  html: baseWrapper(`
    <div class="header">
      <div class="icon">🔑</div>
      <h1>Reset Your Password</h1>
    </div>
    <div class="body">
      <p>Hi <strong>${name}</strong>,</p>
      <p>We received a request to reset your password. Use the code below to proceed:</p>
      <div class="otp-box">
        <div class="otp-code">${otp}</div>
        <div class="expiry">⏱ Expires in <strong>10 minutes</strong></div>
      </div>
      <p>If you did not request a password reset, please ignore this email. Your password will remain unchanged.</p>
      <div class="warning">
        ⚠️ <strong>Never share this code</strong> with anyone. Our team will never ask for it.
      </div>
    </div>
  `),
});

/**
 * Login MFA OTP template.
 * @param {string} name - User's display name
 * @param {string} otp  - Plain 6-digit OTP
 * @returns {{ subject: string, html: string }}
 */
export const loginOtpTemplate = (name, otp) => ({
  subject: '🛡️ Your Login Verification Code – Auth System',
  html: baseWrapper(`
    <div class="header">
      <div class="icon">🛡️</div>
      <h1>Login Verification</h1>
    </div>
    <div class="body">
      <p>Hi <strong>${name}</strong>,</p>
      <p>A sign-in attempt was made to your account. Use the code below to complete login:</p>
      <div class="otp-box">
        <div class="otp-code">${otp}</div>
        <div class="expiry">⏱ Expires in <strong>10 minutes</strong></div>
      </div>
      <p>If you did not attempt to log in, please change your password immediately and contact support.</p>
      <div class="warning">
        ⚠️ <strong>Never share this code</strong> with anyone. Our team will never ask for it.
      </div>
    </div>
  `),
});
