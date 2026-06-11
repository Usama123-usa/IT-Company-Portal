const express = require('express');
const { connectDB } = require('./config/database');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const { startReminderJob } = require('./services/reminderJob');
const routes = require('./routes');
const errorMiddleware = require('./middlewares/errorMiddleware');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Global Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api', routes);

// Base Route
app.get('/', (req, res) => {
    res.json({ message: 'Company Portal API is running' });
});

// Error handling middleware (should be last)
app.use(errorMiddleware);

// MySQL Connection and Server Start
connectDB().then(() => {
    console.log('Connected to MySQL via Sequelize');
    startReminderJob(); // Start the 3-day reminder job
    
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}).catch(err => {
    console.error('MySQL connection error:', err);
    process.exit(1);
});
