const ScheduledJob = require('../models/ScheduledJob');
const cron = require('node-cron');

// Common cron presets for easy use
const CRON_PRESETS = {
  'every-day-9am':       { expr: '0 9 * * *',   label: 'Every day at 9:00 AM' },
  'every-monday-9am':    { expr: '0 9 * * 1',   label: 'Every Monday at 9:00 AM' },
  'every-friday-5pm':    { expr: '0 17 * * 5',  label: 'Every Friday at 5:00 PM' },
  'every-sunday-8pm':    { expr: '0 20 * * 0',  label: 'Every Sunday at 8:00 PM' },
  'every-weekday-9am':   { expr: '0 9 * * 1-5', label: 'Every Weekday at 9:00 AM' },
  'first-of-month-9am':  { expr: '0 9 1 * *',   label: 'First of every month at 9:00 AM' },
};

// @desc   Create a new scheduled job (admin)
// @route  POST /api/scheduled-jobs
const createScheduledJob = async (req, res) => {
  try {
    const {
      name, description, assignTo,
      cronExpression, preset,
      priority, deadlineDaysFromNow,
    } = req.body;

    let finalExpr = cronExpression;
    let scheduleLabel = cronExpression;

    // Use a preset if provided
    if (preset && CRON_PRESETS[preset]) {
      finalExpr = CRON_PRESETS[preset].expr;
      scheduleLabel = CRON_PRESETS[preset].label;
    }

    if (!cron.validate(finalExpr)) {
      return res.status(400).json({ success: false, message: `Invalid cron expression: "${finalExpr}"` });
    }

    const job = await ScheduledJob.create({
      name, description, assignTo,
      createdBy: req.user._id,
      cronExpression: finalExpr,
      scheduleLabel,
      priority,
      deadlineDaysFromNow,
    });

    res.status(201).json({ success: true, message: 'Scheduled job created', data: job });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Get all scheduled jobs
// @route  GET /api/scheduled-jobs
const getAllScheduledJobs = async (req, res) => {
  try {
    const jobs = await ScheduledJob.find()
      .populate('assignTo', 'name email department')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: jobs.length, data: jobs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Update a scheduled job (toggle active, change schedule, etc.)
// @route  PUT /api/scheduled-jobs/:id
const updateScheduledJob = async (req, res) => {
  try {
    const { cronExpression, preset } = req.body;

    if (preset && CRON_PRESETS[preset]) {
      req.body.cronExpression = CRON_PRESETS[preset].expr;
      req.body.scheduleLabel  = CRON_PRESETS[preset].label;
    } else if (cronExpression && !cron.validate(cronExpression)) {
      return res.status(400).json({ success: false, message: 'Invalid cron expression' });
    }

    const job = await ScheduledJob.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });

    res.json({ success: true, message: 'Job updated', data: job });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Delete a scheduled job
// @route  DELETE /api/scheduled-jobs/:id
const deleteScheduledJob = async (req, res) => {
  try {
    const job = await ScheduledJob.findByIdAndDelete(req.params.id);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
    res.json({ success: true, message: 'Scheduled job deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   List available cron presets
// @route  GET /api/scheduled-jobs/presets
const getPresets = (req, res) => {
  const presets = Object.entries(CRON_PRESETS).map(([key, val]) => ({
    key,
    expression: val.expr,
    label: val.label,
  }));
  res.json({ success: true, data: presets });
};

module.exports = {
  createScheduledJob,
  getAllScheduledJobs,
  updateScheduledJob,
  deleteScheduledJob,
  getPresets,
};
