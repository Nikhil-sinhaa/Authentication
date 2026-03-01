import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
            minlength: [2, 'Name must be at least 2 characters'],
            maxlength: [60, 'Name cannot exceed 60 characters'],
        },
        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
        },
        password: {
            type: String,
            required: [true, 'Password is required'],
            minlength: [8, 'Password must be at least 8 characters'],
            select: false, // Never return password in queries by default
        },

        // ─── Email Verification ─────────────────────────────────────────────
        isVerified: {
            type: Boolean,
            default: false,
        },

        // ─── OTP (hashed) ───────────────────────────────────────────────────
        otp: {
            type: String,
            select: false,
        },
        otpExpires: {
            type: Date,
            select: false,
        },
        otpType: {
            type: String,
            enum: ['signup', 'login'],
            select: false,
        },
        otpLastSentAt: {
            type: Date,
            select: false,
        },

        // ─── Account Lock ────────────────────────────────────────────────────
        failedLoginAttempts: {
            type: Number,
            default: 0,
        },
        lockUntil: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true, // createdAt, updatedAt
    }
);

// ─── Virtual: isLocked ────────────────────────────────────────────────────────
userSchema.virtual('isLocked').get(function () {
    return this.lockUntil && this.lockUntil > Date.now();
});

// ─── Instance Method: incrementFailedAttempts ─────────────────────────────────
userSchema.methods.incrementFailedAttempts = async function () {
    const maxAttempts = Number(process.env.MAX_FAILED_ATTEMPTS) || 5;
    const lockMinutes = Number(process.env.LOCK_DURATION_MINUTES) || 30;

    this.failedLoginAttempts += 1;

    if (this.failedLoginAttempts >= maxAttempts) {
        this.lockUntil = new Date(Date.now() + lockMinutes * 60 * 1000);
        this.failedLoginAttempts = 0; // Reset after locking
    }

    await this.save();
};

// ─── Instance Method: resetLoginAttempts ──────────────────────────────────────
userSchema.methods.resetLoginAttempts = async function () {
    this.failedLoginAttempts = 0;
    this.lockUntil = null;
    await this.save();
};

const User = mongoose.model('User', userSchema);

export default User;
