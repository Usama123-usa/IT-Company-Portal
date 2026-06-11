const Settings = require('../models/Settings');
const { sendEmail } = require('../services/emailService');

const getSettings = async (req, res) => {
    try {
        let settings = await Settings.findOne();
        if (!settings) {
            settings = await Settings.create({
                companyName: 'Nexus ERP',
                enableEmailNotifications: true,
                notificationRecipients: []
            });
        }
        res.json(settings);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching settings' });
    }
};

const updateSettings = async (req, res) => {
    try {
        let settings = await Settings.findOne();
        if (settings) {
            await Settings.update(req.body, { where: { id: settings.id } });
            settings = await Settings.findByPk(settings.id);
        } else {
            settings = await Settings.create(req.body);
        }
        res.json(settings);
    } catch (error) {
        console.error("Settings update error:", error);
        res.status(500).json({ message: 'Error updating settings' });
    }
};

const testEmail = async (req, res) => {
    try {
        const { to } = req.body;
        if (!to) return res.status(400).json({ message: 'Recipient email is required' });

        const result = await sendEmail({
            to,
            subject: 'SMTP Configuration Test',
            html: '<p>This is a test email to verify your SMTP configuration. If you received this, your settings are correct!</p>',
            force: true
        });

        if (result.success) {
            res.json({ message: 'Test email sent successfully!' });
        } else {
            res.status(500).json({ message: 'Failed to send test email', error: result.error || result.message });
        }
    } catch (error) {
        res.status(500).json({ message: 'Internal error during test email' });
    }
};

module.exports = {
    getSettings,
    updateSettings,
    testEmail
};
