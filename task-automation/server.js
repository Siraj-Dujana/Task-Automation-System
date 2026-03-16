const express = require('express');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const { startAllJobs } = require('./jobs/cronJobs');

dotenv.config();
connectDB();

const app = express();
app.use(express.json());

// ── Routes ───────────────────────────────────────────────────
app.use('/api/auth',           require('./routes/authRoutes'));
app.use('/api/tasks',          require('./routes/taskRoutes'));
app.use('/api/scheduled-jobs', require('./routes/scheduledJobRoutes'));
app.use('/api/notifications',  require('./routes/notificationRoutes'));

// Health check
app.get('/', (req, res) => {
  res.json({ message: 'Task Automation API is running 🚀' });
});

// 404
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ── Start all cron jobs ───────────────────────────────────────
startAllJobs();

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
