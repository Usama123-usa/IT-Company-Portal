const cron = require('node-cron');
const Invoice = require('../models/Invoice');
const { sendEmail } = require('./emailService');

const startReminderJob = () => {
    // Run every day at 9:00 AM
    cron.schedule('0 9 * * *', async () => {
        console.log("Running 3-day invoice reminder job...");
        try {
            const threeDaysAgo = new Date();
            threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

            // Find unpaid invoices that are at least 3 days old and haven't sent a reminder yet
            const pendingInvoices = await Invoice.find({
                status: 'Unpaid',
                reminderSentStatus: 'Pending',
                issueDate: { $lte: threeDaysAgo },
                recipientEmail: { $exists: true, $ne: '' }
            });

            console.log(`Found ${pendingInvoices.length} invoices to send reminders for.`);

            for (const invoice of pendingInvoices) {
                const mailSent = await sendEmail({
                    to: invoice.recipientEmail,
                    subject: `Reminder: Invoice ${invoice.invoiceNumber} Pending`,
                    html: `
                        <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee;">
                            <h2 style="color: #19A4FF;">Invoice Reminder</h2>
                            <p>Dear Client,</p>
                            <p>This is a friendly reminder that your invoice <strong>${invoice.invoiceNumber}</strong> for the amount of <strong>${invoice.currency} ${invoice.totalAmount}</strong> is still pending.</p>
                            <p>Please arrange for the payment at your earliest convenience. If you have already paid, please ignore this email.</p>
                            <hr />
                            <p style="font-size: 12px; color: #777;">Thank you for your business!</p>
                        </div>
                    `
                });

                if (mailSent.success) {
                    invoice.reminderSentStatus = 'Sent';
                } else {
                    invoice.reminderSentStatus = 'Failed';
                }
                invoice.lastEmailSentDate = new Date();
                await invoice.save();
            }
        } catch (error) {
            console.error("Reminder job execution error:", error);
        }
    });

    console.log("Invoice reminder job scheduled (Daily at 9:00 AM).");
};

module.exports = { startReminderJob };
