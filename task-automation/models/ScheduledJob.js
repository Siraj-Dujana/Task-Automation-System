const mongoose = require('mongoose');

// Admins can create "scheduled jobs" that automatically assign tasks
// to interns on a recurring cron schedule (daily, weekly, etc.)
const scheduledJobSchema = new mongoose.Schema(
  {
    name:        { type: String, required: true, trim: true }, // e.g. "Weekly Status Report"
    description: { type: String, trim: true },

    // Who gets auto-assigned this task
    assignTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Cron expression — e.g. "0 9 * * 1" = every Monday at 9am
    cronExpression: {
      type: String,
      required: true,
    },

    // Human-readable label for the schedule
    scheduleLabel: {
      type: String, // e.g. "Every Monday at 9:00 AM"
    },

    priority:   { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },

    // How many days from creation should the auto-generated task be due?
    deadlineDaysFromNow: {
      type: Number,
      default: 3,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    lastRunAt:  { type: Date },
    totalRuns:  { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ScheduledJob', scheduledJobSchema);
