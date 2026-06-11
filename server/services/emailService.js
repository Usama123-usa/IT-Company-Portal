const nodemailer = require('nodemailer');
const Settings = require('../models/Settings');

/**
 * Send email using SMTP settings from database.
 * @param {Object} options - Email options (to, subject, html)
 */
const sendEmail = async ({ to, subject, html, force = false }) => {
    try {
        const settings = await Settings.getSettings();
        const enableNotif = process.env.ENABLE_EMAIL_NOTIFICATIONS === 'true' || settings.enableEmailNotifications;
        
        if (!enableNotif && !force) {
            console.log("Email notifications are disabled.");
            return { success: false, message: "Email notifications are disabled." };
        }


        const smtpHost = process.env.SMTP_HOST || settings.smtpHost;
        const smtpPort = parseInt(process.env.SMTP_PORT) || settings.smtpPort || 587;
        const smtpUser = process.env.SMTP_USER || settings.smtpUser;
        const smtpPass = process.env.SMTP_PASS || settings.smtpPass;
        const smtpSecure = process.env.SMTP_SECURE === 'true' || settings.smtpSecure || false;
        const smtpFrom = settings.smtpFrom || process.env.SMTP_FROM || smtpUser;

        if (!smtpHost || !smtpUser || !smtpPass) {
            console.error("SMTP settings are incomplete.");
            return { success: false, message: "SMTP settings are incomplete." };
        }

        const transporter = nodemailer.createTransport({
            host: smtpHost,
            port: smtpPort,
            secure: smtpSecure,
            auth: {
                user: smtpUser,
                pass: smtpPass,
            },
            tls: {
                rejectUnauthorized: false
            }
        });

        const mailOptions = {
            from: smtpFrom,
            to,
            cc: settings.notificationRecipients && settings.notificationRecipients.length > 0 
                ? settings.notificationRecipients 
                : undefined,
            subject,
            html,
        };

        const result = await transporter.sendMail(mailOptions);
        console.log(`Email sent successfully to ${to} (CC: ${mailOptions.cc || 'None'})`);
        return { success: true, result };
    } catch (error) {
        console.error("Email send error:", error);
        return { success: false, error: error.message };
    }
};

module.exports = { sendEmail };
