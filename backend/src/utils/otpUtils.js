import crypto from 'crypto';
import bcrypt from 'bcryptjs';

/**
 * Generate a cryptographically secure 6-digit OTP.
 * @returns {string} 6-digit OTP string (zero-padded)
 */
export const generateOtp = () => {
    // Random number between 0–999999, zero-padded to 6 digits
    const otp = crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
    return otp;
};

/**
 * Hash an OTP using bcrypt.
 * @param {string} otp - Plain OTP string
 * @returns {Promise<string>} Hashed OTP
 */
export const hashOtp = async (otp) => {
    const saltRounds = Number(process.env.OTP_SALT_ROUNDS) || 10;
    return bcrypt.hash(otp, saltRounds);
};

/**
 * Verify a plain OTP against a stored bcrypt hash.
 * @param {string} plain  - Plain OTP submitted by user
 * @param {string} hashed - bcrypt hash stored in DB
 * @returns {Promise<boolean>}
 */
export const verifyOtp = async (plain, hashed) => {
    return bcrypt.compare(plain, hashed);
};

/**
 * Check whether the OTP cooldown window has passed.
 * @param {Date|null} lastSentAt - Timestamp of last OTP send
 * @returns {{ allowed: boolean, remainingSeconds: number }}
 */
export const checkOtpCooldown = (lastSentAt) => {
    const cooldown = Number(process.env.OTP_COOLDOWN_SECONDS) || 60;
    if (!lastSentAt) return { allowed: true, remainingSeconds: 0 };
    const elapsed = (Date.now() - new Date(lastSentAt).getTime()) / 1000;
    if (elapsed >= cooldown) return { allowed: true, remainingSeconds: 0 };
    return { allowed: false, remainingSeconds: Math.ceil(cooldown - elapsed) };
};
