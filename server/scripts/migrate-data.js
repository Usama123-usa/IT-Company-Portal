const mongoose = require('mongoose');
const { Sequelize, DataTypes } = require('sequelize');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

dotenv.config({ path: path.join(__dirname, '../.env') });

// --- MySQL Setup ---
const sequelize = new Sequelize(
    process.env.DB_NAME || 'erp_portal',
    process.env.DB_USER || 'root',
    process.env.DB_PASSWORD || '',
    {
        host: process.env.DB_HOST || 'localhost',
        dialect: 'mysql',
        logging: false
    }
);

// Import Sequelize Models
const User = require('../models/User');
const Employee = require('../models/Employee');
const Client = require('../models/Client');
const { Project, ProjectTeam, ProjectDocumentation } = require('../models/Project');
const FinanceCategory = require('../models/FinanceCategory');
const FinanceSubcategory = require('../models/FinanceSubcategory');
const FinanceTransaction = require('../models/FinanceTransaction');
const { Invoice, InvoiceItem } = require('../models/Invoice');
const Attendance = require('../models/Attendance');
const AssetCategory = require('../models/AssetCategory');
const AssetSubcategory = require('../models/AssetSubcategory');
const Asset = require('../models/Asset');
const Holiday = require('../models/Holiday');
const Settings = require('../models/Settings');
const File = require('../models/Files');

// --- MongoDB Setup (Inline Schemas since original files were overwritten) ---
const mongoConn = mongoose.createConnection(process.env.MONGODB_URI || 'mongodb://localhost:27017/erp_portal');

const MongoUser = mongoConn.model('User', new mongoose.Schema({ email: String, name: String, roles: [String], password: String }, { timestamps: true }));
const MongoEmployee = mongoConn.model('Employee', new mongoose.Schema({ firstName: String, lastName: String, employee_id: String, email: String, phone: String, gender: String, dateOfBirth: Date, imageUrl: String, department: String, role: String, hireDate: Date, workLocation: String, bankName: String, accountNumber: String, iban: String, address: String, city: String, zipCode: String, country: String, baseSalary: Number, currency: String, payFrequency: String, contractStartDate: Date, contractEndDate: Date, contractType: String, cnicNumber: String, cnicFile: String, contractFile: String, portalAccess: Boolean, managerPermissions: Boolean, status: String }, { timestamps: true }));
const MongoClient = mongoConn.model('Client', new mongoose.Schema({ clientName: String, companyName: String, email: String, phone: String, alternatePhone: String, website: String, clientType: String, status: String, country: String, state: String, city: String, postalCode: String, fullAddress: String, currency: String, paymentTerms: String }, { timestamps: true }));
const MongoProject = mongoConn.model('Project', new mongoose.Schema({ projectTitle: String, priority: String, startDate: Date, endDate: Date, category: String, budget: Number, projectSource: String, description: String, notes: String, clientInformation: Object, documentation: Array, team: Array, status: String, tags: [String] }, { timestamps: true }));
const MongoFinanceCategory = mongoConn.model('FinanceCategory', new mongoose.Schema({ name: String, mainType: String, createdBy: String }, { timestamps: true }));
const MongoFinanceSubcategory = mongoConn.model('FinanceSubcategory', new mongoose.Schema({ name: String, categoryId: mongoose.Schema.Types.ObjectId, createdBy: String }, { timestamps: true }));
const MongoFinanceTransaction = mongoConn.model('FinanceTransaction', new mongoose.Schema({ amount: Number, description: String, mainType: String, units: Number, categoryId: mongoose.Schema.Types.ObjectId, subcategoryId: mongoose.Schema.Types.ObjectId, date: Date, invoiceReference: String, attachment: String, createdBy: String, isScheduled: Boolean, scheduledDate: Date, isRecurring: Boolean, recurringInterval: String, recipientEmail: String, emailSentStatus: String, lastEmailSentDate: Date }, { timestamps: true }));
const MongoInvoice = mongoConn.model('Invoice', new mongoose.Schema({ clientName: String, invoiceNumber: String, billingAddress: String, issueDate: Date, dueDate: Date, lineItems: Array, totalAmount: Number, pkrAmount: Number, exchangeRate: Number, originalAmount: Number, currency: String, taxAmount: Number, status: String, createdBy: String, isScheduled: Boolean, scheduledDate: Date, isRecurring: Boolean, recurringInterval: String, recipientEmail: String, emailSentStatus: String, reminderSentStatus: String, lastEmailSentDate: Date }, { timestamps: true }));
const MongoAttendance = mongoConn.model('Attendance', new mongoose.Schema({ employeeId: mongoose.Schema.Types.ObjectId, date: String, status: String, checkIn: String, checkOut: String, leaveType: String, reason: String }, { timestamps: true }));
const MongoAssetCategory = mongoConn.model('AssetCategory', new mongoose.Schema({ category_name: String }, { timestamps: true }));
const MongoAssetSubcategory = mongoConn.model('AssetSubcategory', new mongoose.Schema({ subcategory_name: String, category_id: mongoose.Schema.Types.ObjectId }, { timestamps: true }));
const MongoAsset = mongoConn.model('Asset', new mongoose.Schema({ asset_name: String, category_id: mongoose.Schema.Types.ObjectId, subcategory_id: mongoose.Schema.Types.ObjectId, description: String, purchase_date: String, purchase_price: Number, location: String, assigned_to: mongoose.Schema.Types.ObjectId, notes: String }, { timestamps: true }));
const MongoHoliday = mongoConn.model('Holiday', new mongoose.Schema({ holiday_name: String, start_date: String, end_date: String, description: String }, { timestamps: true }));
const MongoSettings = mongoConn.model('Settings', new mongoose.Schema({ companyName: String, companyLogo: String, supportEmail: String, phone: String, address: String, currency: String, taxSlab: String, twoFactorEnabled: Boolean, passwordPolicy: String, sessionTimeout: Number, lockAfter: Number, taskReminders: Boolean, smtpHost: String, smtpPort: Number, smtpUser: String, smtpPass: String, smtpFrom: String, smtpSecure: Boolean, enableEmailNotifications: Boolean, notificationRecipients: [String] }, { timestamps: true }));

async function migrate() {
    console.log('Starting migration...');
    
    // Sync MySQL tables
    await sequelize.authenticate();
    console.log('Connected to MySQL.');
    await sequelize.sync({ force: true }); // Drop and recreate tables based on models
    console.log('MySQL models synced.');

    // Storage for mapping MongoDB IDs to MySQL IDs
    const idMap = {
        User: {},
        Employee: {},
        Client: {},
        FinanceCategory: {},
        FinanceSubcategory: {},
        AssetCategory: {},
        AssetSubcategory: {},
        Project: {},
        Invoice: {}
    };

    // 1. Migrate Users
    console.log('Migrating Users...');
    const mongoUsers = await MongoUser.find();
    for (const mu of mongoUsers) {
        try {
            const u = await User.create({
                name: mu.name,
                email: mu.email,
                password: mu.password,
                roles: mu.roles,
                mongodb_id: mu._id.toString(),
                createdAt: mu.createdAt,
                updatedAt: mu.updatedAt
            }, { hooks: false });
            idMap.User[mu._id.toString()] = u.id;
        } catch (err) {
            console.error(`Failed to migrate User ${mu.email}:`, err.message);
        }
    }

    // 2. Migrate Employees
    console.log('Migrating Employees...');
    const mongoEmployees = await MongoEmployee.find();
    for (const me of mongoEmployees) {
        try {
            const e = await Employee.create({
                firstName: me.firstName,
                lastName: me.lastName,
                employee_id: me.employee_id,
                name: me.name,
                email: me.email,
                phone: me.phone,
                gender: me.gender,
                dateOfBirth: me.dateOfBirth,
                imageUrl: me.imageUrl,
                department: me.department,
                role: me.role,
                hireDate: me.hireDate,
                workLocation: me.workLocation,
                bankName: me.bankName,
                accountNumber: me.accountNumber,
                iban: me.iban,
                address: me.address,
                city: me.city,
                zipCode: me.zipCode,
                country: me.country,
                baseSalary: me.baseSalary,
                currency: me.currency,
                payFrequency: me.payFrequency,
                contractStartDate: me.contractStartDate,
                contractEndDate: me.contractEndDate,
                contractType: me.contractType,
                cnicNumber: me.cnicNumber,
                cnicFile: me.cnicFile,
                contractFile: me.contractFile,
                portalAccess: me.portalAccess,
                managerPermissions: me.managerPermissions,
                status: me.status,
                mongodb_id: me._id.toString(),
                createdAt: me.createdAt,
                updatedAt: me.updatedAt
            });
            idMap.Employee[me._id.toString()] = e.id;
        } catch (err) {
            console.error(`Failed to migrate Employee ${me.email}:`, err.message);
        }
    }

    // 3. Migrate Clients
    console.log('Migrating Clients...');
    const mongoClients = await MongoClient.find();
    for (const mc of mongoClients) {
        try {
            const c = await Client.create({
                clientName: mc.clientName,
                companyName: mc.companyName || '',
                email: mc.email,
                phone: mc.phone || 'N/A',
                alternatePhone: mc.alternatePhone,
                website: mc.website,
                clientType: mc.clientType,
                status: mc.status,
                country: mc.country,
                state: mc.state,
                city: mc.city,
                postalCode: mc.postalCode,
                fullAddress: mc.fullAddress,
                currency: mc.currency,
                paymentTerms: mc.paymentTerms,
                mongodb_id: mc._id.toString(),
                createdAt: mc.createdAt,
                updatedAt: mc.updatedAt
            });
            idMap.Client[mc._id.toString()] = c.id;
        } catch (err) {
            console.error(`Failed to migrate Client ${mc.email}:`, err.message);
        }
    }

    // 4. Migrate Finance Categories
    console.log('Migrating Finance Categories...');
    const mongoFinCats = await MongoFinanceCategory.find();
    for (const mfc of mongoFinCats) {
        try {
            const fc = await FinanceCategory.create({
                name: mfc.name,
                mainType: mfc.mainType,
                createdBy: mfc.createdBy,
                mongodb_id: mfc._id.toString(),
                createdAt: mfc.createdAt,
                updatedAt: mfc.updatedAt
            });
            idMap.FinanceCategory[mfc._id.toString()] = fc.id;
        } catch (err) {
            console.error(`Failed to migrate FinanceCategory ${mfc.name}:`, err.message);
        }
    }

    // 5. Migrate Finance Subcategories
    console.log('Migrating Finance Subcategories...');
    const mongoFinSubcats = await MongoFinanceSubcategory.find();
    for (const mfsc of mongoFinSubcats) {
        try {
            const fsc = await FinanceSubcategory.create({
                name: mfsc.name,
                categoryId: idMap.FinanceCategory[mfsc.categoryId.toString()],
                createdBy: mfsc.createdBy,
                mongodb_id: mfsc._id.toString(),
                createdAt: mfsc.createdAt,
                updatedAt: mfsc.updatedAt
            });
            idMap.FinanceSubcategory[mfsc._id.toString()] = fsc.id;
        } catch (err) {
            console.error(`Failed to migrate FinanceSubcategory ${mfsc.name}:`, err.message);
        }
    }

    // 6. Migrate Invoices
    console.log('Migrating Invoices...');
    const mongoInvoices = await MongoInvoice.find();
    for (const mi of mongoInvoices) {
        try {
            const i = await Invoice.create({
                clientName: mi.clientName,
                invoiceNumber: mi.invoiceNumber,
                billingAddress: mi.billingAddress,
                issueDate: mi.issueDate,
                dueDate: mi.dueDate,
                totalAmount: mi.totalAmount,
                pkrAmount: mi.pkrAmount,
                exchangeRate: mi.exchangeRate,
                originalAmount: mi.originalAmount,
                currency: mi.currency,
                taxAmount: mi.taxAmount,
                status: mi.status,
                createdBy: mi.createdBy,
                isScheduled: mi.isScheduled,
                scheduledDate: mi.scheduledDate,
                isRecurring: mi.isRecurring,
                recurringInterval: mi.recurringInterval,
                recipientEmail: mi.recipientEmail,
                emailSentStatus: mi.emailSentStatus,
                reminderSentStatus: mi.reminderSentStatus,
                lastEmailSentDate: mi.lastEmailSentDate,
                mongodb_id: mi._id.toString(),
                createdAt: mi.createdAt,
                updatedAt: mi.updatedAt
            });
            idMap.Invoice[mi._id.toString()] = i.id;

            // Migrate line items
            if (mi.lineItems && Array.isArray(mi.lineItems)) {
                for (const item of mi.lineItems) {
                    await InvoiceItem.create({
                        invoice_id: i.id,
                        description: item.description,
                        qty: item.qty,
                        amount: item.amount
                    });
                }
            }
        } catch (err) {
            console.error(`Failed to migrate Invoice ${mi.invoiceNumber}:`, err.message);
        }
    }

    // 7. Migrate Finance Transactions
    console.log('Migrating Finance Transactions...');
    const mongoTxs = await MongoFinanceTransaction.find();
    for (const mtx of mongoTxs) {
        try {
            await FinanceTransaction.create({
                amount: mtx.amount,
                description: mtx.description,
                mainType: mtx.mainType,
                units: mtx.units,
                categoryId: idMap.FinanceCategory[mtx.categoryId.toString()],
                subcategoryId: idMap.FinanceSubcategory[mtx.subcategoryId.toString()],
                date: mtx.date,
                invoiceReference: mtx.invoiceReference,
                attachment: mtx.attachment,
                createdBy: mtx.createdBy,
                isScheduled: mtx.isScheduled,
                scheduledDate: mtx.scheduledDate,
                isRecurring: mtx.isRecurring,
                recurringInterval: mtx.recurringInterval,
                recipientEmail: mtx.recipientEmail,
                emailSentStatus: mtx.emailSentStatus,
                lastEmailSentDate: mtx.lastEmailSentDate,
                mongodb_id: mtx._id.toString(),
                createdAt: mtx.createdAt,
                updatedAt: mtx.updatedAt
            });
            if (mtx.attachment) {
                await File.create({
                    filename: path.basename(mtx.attachment),
                    filepath: mtx.attachment,
                    uploaded_at: mtx.createdAt
                });
            }
        } catch (err) {
            console.error(`Failed to migrate Transaction ${mtx.description}:`, err.message);
        }
    }

    // 8. Migrate Attendance
    console.log('Migrating Attendance...');
    const mongoAtt = await MongoAttendance.find();
    for (const ma of mongoAtt) {
        try {
            await Attendance.create({
                employeeId: idMap.Employee[ma.employeeId.toString()],
                date: ma.date,
                status: ma.status,
                checkIn: ma.checkIn,
                checkOut: ma.checkOut,
                leaveType: ma.leaveType,
                reason: ma.reason,
                mongodb_id: ma._id.toString(),
                createdAt: ma.createdAt,
                updatedAt: ma.updatedAt
            });
        } catch (err) {
            console.error(`Failed to migrate Attendance for ${ma.employeeId}:`, err.message);
        }
    }

    // 9. Migrate Asset Categories
    console.log('Migrating Asset Categories...');
    const mongoAssetCats = await MongoAssetCategory.find();
    for (const mac of mongoAssetCats) {
        try {
            const ac = await AssetCategory.create({
                category_name: mac.category_name,
                mongodb_id: mac._id.toString()
            });
            idMap.AssetCategory[mac._id.toString()] = ac.id;
        } catch (err) {
            console.error(`Failed to migrate AssetCategory ${mac.category_name}:`, err.message);
        }
    }

    // 10. Migrate Asset Subcategories
    console.log('Migrating Asset Subcategories...');
    const mongoAssetSubcats = await MongoAssetSubcategory.find();
    for (const masc of mongoAssetSubcats) {
        try {
            const asc = await AssetSubcategory.create({
                subcategory_name: masc.subcategory_name,
                category_id: idMap.AssetCategory[masc.category_id.toString()],
                mongodb_id: masc._id.toString()
            });
            idMap.AssetSubcategory[masc._id.toString()] = asc.id;
        } catch (err) {
            console.error(`Failed to migrate AssetSubcategory ${masc.subcategory_name}:`, err.message);
        }
    }

    // 11. Migrate Assets
    console.log('Migrating Assets...');
    const mongoAssets = await MongoAsset.find();
    for (const ma of mongoAssets) {
        try {
            await Asset.create({
                asset_name: ma.asset_name,
                category_id: idMap.AssetCategory[ma.category_id.toString()],
                subcategory_id: ma.subcategory_id ? idMap.AssetSubcategory[ma.subcategory_id.toString()] : null,
                description: ma.description,
                purchase_date: ma.purchase_date,
                purchase_price: ma.purchase_price,
                location: ma.location,
                assigned_to: ma.assigned_to ? idMap.Employee[ma.assigned_to.toString()] : null,
                notes: ma.notes,
                mongodb_id: ma._id.toString()
            });
        } catch (err) {
            console.error(`Failed to migrate Asset ${ma.asset_name}:`, err.message);
        }
    }

    // 12. Migrate Holidays
    console.log('Migrating Holidays...');
    const mongoHolidays = await MongoHoliday.find();
    for (const mh of mongoHolidays) {
        try {
            await Holiday.create({
                holiday_name: mh.holiday_name,
                start_date: mh.start_date,
                end_date: mh.end_date,
                description: mh.description,
                mongodb_id: mh._id.toString()
            });
        } catch (err) {
            console.error(`Failed to migrate Holiday ${mh.holiday_name}:`, err.message);
        }
    }

    // 13. Migrate Projects
    console.log('Migrating Projects...');
    const mongoProjects = await MongoProject.find();
    for (const mp of mongoProjects) {
        try {
            const p = await Project.create({
                projectTitle: mp.projectTitle,
                priority: mp.priority,
                startDate: mp.startDate,
                endDate: mp.endDate,
                category: mp.category,
                budget: mp.budget,
                projectSource: mp.projectSource,
                description: mp.description,
                notes: mp.notes,
                clientName: mp.clientInformation?.name,
                clientEmail: mp.clientInformation?.email,
                clientPhone: mp.clientInformation?.phone,
                clientCompany: mp.clientInformation?.company,
                clientCountry: mp.clientInformation?.country,
                status: mp.status,
                tags: mp.tags,
                mongodb_id: mp._id.toString(),
                createdAt: mp.createdAt,
                updatedAt: mp.updatedAt
            });

            // Team members
            if (mp.team && Array.isArray(mp.team)) {
                for (const t of mp.team) {
                    try {
                        if (t.employeeId) {
                            await ProjectTeam.create({
                                project_id: p.id,
                                employeeId: idMap.Employee[t.employeeId.toString()],
                                task: t.task,
                                assignedDate: t.assignedDate
                            });
                        }
                    } catch (teamErr) {
                        console.error(`Failed to migrate Team Member for Project ${mp.projectTitle}:`, teamErr.message);
                    }
                }
            }

            // Documentation
            if (mp.documentation && Array.isArray(mp.documentation)) {
                for (const doc of mp.documentation) {
                    try {
                        await ProjectDocumentation.create({
                            project_id: p.id,
                            filename: doc.filename,
                            url: doc.url
                        });
                        if (doc.url) await File.create({ filename: doc.filename, filepath: doc.url, uploaded_at: mp.createdAt });
                    } catch (docErr) {
                        console.error(`Failed to migrate Documentation for Project ${mp.projectTitle}:`, docErr.message);
                    }
                }
            }
        } catch (err) {
            console.error(`Failed to migrate Project ${mp.projectTitle}:`, err.message);
        }
    }

    // 14. Migrate Settings
    console.log('Migrating Settings...');
    try {
        const mongoSettings = await MongoSettings.findOne();
        if (mongoSettings) {
            await Settings.create({
                companyName: mongoSettings.companyName,
                companyLogo: mongoSettings.companyLogo,
                supportEmail: mongoSettings.supportEmail,
                phone: mongoSettings.phone,
                address: mongoSettings.address,
                currency: mongoSettings.currency,
                taxSlab: mongoSettings.taxSlab,
                twoFactorEnabled: mongoSettings.twoFactorEnabled,
                passwordPolicy: mongoSettings.passwordPolicy,
                sessionTimeout: mongoSettings.sessionTimeout,
                lockAfter: mongoSettings.lockAfter,
                taskReminders: mongoSettings.taskReminders,
                smtpHost: mongoSettings.smtpHost,
                smtpPort: mongoSettings.smtpPort,
                smtpUser: mongoSettings.smtpUser,
                smtpPass: mongoSettings.smtpPass,
                smtpFrom: mongoSettings.smtpFrom,
                smtpSecure: mongoSettings.smtpSecure,
                enableEmailNotifications: mongoSettings.enableEmailNotifications,
                notificationRecipients: mongoSettings.notificationRecipients,
                mongodb_id: mongoSettings._id.toString(),
                createdAt: mongoSettings.createdAt,
                updatedAt: mongoSettings.updatedAt
            });
        }
    } catch (err) {
        console.error('Failed to migrate Settings:', err.message);
    }

    console.log('Migration completed successfully!');
    process.exit(0);
}

migrate().catch(err => {
    console.error('Migration failed:', err);
    process.exit(1);
});
