const { sequelize } = require('./config/database');
const User = require('./models/User');
const Employee = require('./models/Employee');
const Client = require('./models/Client');
const { Project, ProjectTeam, ProjectDocumentation } = require('./models/Project');
const FinanceCategory = require('./models/FinanceCategory');
const FinanceSubcategory = require('./models/FinanceSubcategory');
const FinanceTransaction = require('./models/FinanceTransaction');
const { Invoice, InvoiceItem } = require('./models/Invoice');
const Attendance = require('./models/Attendance');
const AssetCategory = require('./models/AssetCategory');
const AssetSubcategory = require('./models/AssetSubcategory');
const Asset = require('./models/Asset');
const Holiday = require('./models/Holiday');
const Settings = require('./models/Settings');
const Files = require('./models/Files');

const syncDB = async () => {
    try {
        console.log('Starting DB synchronization (alter: true)...');
        await sequelize.sync({ alter: true });
        console.log('Database synchronized successfully.');
        process.exit(0);
    } catch (error) {
        console.error('Error synchronizing database:', error);
        process.exit(1);
    }
};

syncDB();
