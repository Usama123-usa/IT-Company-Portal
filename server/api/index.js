require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const { sequelize } = require('../config/database');
const routes = require('../routes');
const errorMiddleware = require('../middlewares/errorMiddleware');

const app = express();

app.use(cors({ origin: '*' }));
app.use(express.json());
app.use('/api', routes);

app.get('/', (req, res) => {
    res.json({ message: 'Company Portal API is running' });
});

app.use(errorMiddleware);

let initialized = false;

const handler = async (req, res) => {
    if (!initialized) {
        try {
            await sequelize.authenticate();
            await sequelize.sync({ force: false });
            initialized = true;
            console.log('PostgreSQL connected and synced.');
        } catch (err) {
            console.error('DB init error:', err);
            return res.status(500).json({ error: 'Database connection failed' });
        }
    }
    return app(req, res);
};

module.exports = handler;
