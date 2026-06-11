const { Employee } = require('./models/Employee');
const { sequelize } = require('./config/database');

async function checkData() {
    try {
        await sequelize.authenticate();
        const employees = await require('./models/Employee').findAll();
        console.log('Total Employees:', employees.length);
        employees.forEach(emp => {
            console.log(`ID: ${emp.id}, Name: ${emp.name}, Image: ${emp.imageUrl}`);
        });
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkData();
