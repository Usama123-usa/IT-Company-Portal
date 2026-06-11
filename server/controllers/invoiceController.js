const { Op } = require('sequelize');
const { Invoice, InvoiceItem } = require('../models/Invoice');
const Settings = require('../models/Settings');
const { sendEmail } = require('../services/emailService');

const getAllInvoices = async (req, res) => {
    try {
        const { filter, from, to } = req.query;
        let whereQuery = {};

        if (filter && filter !== 'all') {
            const now = new Date();
            let startDate = new Date();
            startDate.setHours(0, 0, 0, 0);

            if (filter === '30d') startDate.setDate(now.getDate() - 30);
            else if (filter === '60d') startDate.setDate(now.getDate() - 60);
            else if (filter === '90d') startDate.setDate(now.getDate() - 90);
            else if (filter === '6m') startDate.setMonth(now.getMonth() - 6);
            else if (filter === '1y') startDate.setFullYear(now.getFullYear() - 1);
            else if (filter === 'ytd') {
                startDate = new Date(now.getFullYear(), 5, 1);
                if (now < startDate) startDate.setFullYear(now.getFullYear() - 1);
            } else if (filter === 'custom' && from && to) {
                const sDate = new Date(from);
                const eDate = new Date(to);
                eDate.setHours(23, 59, 59, 999);
                whereQuery.issueDate = { [Op.between]: [sDate, eDate] };
            }

            if (filter !== 'custom') {
                whereQuery.issueDate = { [Op.gte]: startDate };
            }
        }

        const invoices = await Invoice.findAll({
            where: whereQuery,
            include: [{ model: InvoiceItem, as: 'lineItems' }],
            order: [['createdAt', 'DESC']]
        });
        res.json(invoices);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching invoices' });
    }
};

const getNextInvoiceNumber = async (req, res) => {
    try {
        const lastInvoice = await Invoice.findOne({ order: [['createdAt', 'DESC']] });
        let nextNumber = "INV-001";
        if (lastInvoice && lastInvoice.invoiceNumber) {
            const match = lastInvoice.invoiceNumber.match(/\d+$/);
            if (match) {
                const num = parseInt(match[0]) + 1;
                nextNumber = lastInvoice.invoiceNumber.replace(/\d+$/, num.toString().padStart(match[0].length, '0'));
            }
        }
        res.json({ nextNumber });
    } catch (error) {
        console.error("Next number error:", error);
        res.status(500).json({ message: 'Error generating next invoice number' });
    }
};

const createInvoice = async (req, res) => {
    try {
        const { lineItems, ...invoiceData } = req.body;
        const invoice = await Invoice.create({ ...invoiceData, createdBy: req.email });

        if (lineItems && Array.isArray(lineItems)) {
            for (const item of lineItems) {
                await InvoiceItem.create({ ...item, invoice_id: invoice.id });
            }
        }

        const settings = await Settings.findOne();
        const isEmailEnabled = process.env.ENABLE_EMAIL_NOTIFICATIONS === 'true' || (settings && settings.enableEmailNotifications);
        
        if (isEmailEnabled && settings && settings.notificationRecipients && settings.notificationRecipients.length > 0) {
            try {
                const result = await sendEmail({
                    to: settings.notificationRecipients[0],
                    subject: `New Invoice Generated: ${invoice.invoiceNumber}`,
                    html: `
                        <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 10px; max-width: 600px;">
                            <h2 style="color: #19A4FF; margin-top: 0;">New Invoice Notification</h2>
                            <p>A new invoice has been generated in the system.</p>
                            <div style="background-color: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0;">
                                <p style="margin: 5px 0;"><strong>Invoice Number:</strong> ${invoice.invoiceNumber}</p>
                                <p style="margin: 5px 0;"><strong>Client Name:</strong> ${invoice.clientName}</p>
                                <p style="margin: 5px 0;"><strong>Total Amount:</strong> ${invoice.currency} ${invoice.totalAmount.toLocaleString()}</p>
                                <p style="margin: 5px 0;"><strong>Issue Date:</strong> ${new Date(invoice.issueDate).toLocaleDateString()}</p>
                                <p style="margin: 5px 0;"><strong>Due Date:</strong> ${new Date(invoice.dueDate).toLocaleDateString()}</p>
                            </div>
                            <p>Please log in to the portal for more details.</p>
                            <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
                            <p style="font-size: 12px; color: #888;">This is an automated notification from the Company Portal.</p>
                        </div>
                    `
                });

                if (result.success) {
                    invoice.emailSentStatus = 'Sent';
                    invoice.lastEmailSentDate = new Date();
                    await invoice.save();
                }
            } catch (emailErr) {
                console.error("Email trigger error:", emailErr);
            }
        }

        const populated = await Invoice.findByPk(invoice.id, {
            include: [{ model: InvoiceItem, as: 'lineItems' }]
        });
        res.status(201).json(populated);
    } catch (error) {
        res.status(400).json({ message: 'Error creating invoice', error: error.message });
    }
};

const updateInvoice = async (req, res) => {
    try {
        const { lineItems, ...invoiceData } = req.body;
        await Invoice.update(invoiceData, { where: { id: req.params.id } });
        
        if (lineItems && Array.isArray(lineItems)) {
            await InvoiceItem.destroy({ where: { invoice_id: req.params.id } });
            for (const item of lineItems) {
                await InvoiceItem.create({ ...item, invoice_id: req.params.id });
            }
        }
        
        const invoice = await Invoice.findByPk(req.params.id, {
            include: [{ model: InvoiceItem, as: 'lineItems' }]
        });
        res.json(invoice);
    } catch (error) {
        res.status(400).json({ message: 'Error updating invoice' });
    }
};

const deleteInvoice = async (req, res) => {
    try {
        const deleted = await Invoice.destroy({ where: { id: req.params.id } });
        if (!deleted) return res.status(404).json({ message: 'Invoice not found' });
        res.json({ message: 'Invoice deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting invoice' });
    }
};

module.exports = {
    getAllInvoices,
    getNextInvoiceNumber,
    createInvoice,
    updateInvoice,
    deleteInvoice
};
