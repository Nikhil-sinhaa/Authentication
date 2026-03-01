import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT),
    secure: process.env.EMAIL_SECURE === 'true', // true for port 465
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

// Verify transporter connection on startup (non-fatal)
transporter.verify((error) => {
    if (error) {
        console.warn(`⚠️  Email transporter warning: ${error.message}`);
    } else {
        console.log('✅ Email transporter ready');
    }
});

export default transporter;
