const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    title:       { type: String, required: true, trim: true },
    description: { type: String, trim: true },

    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    deadline: { type: Date, required: true },

    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },

    status: {
      type: String,
      enum: ['pending', 'in-progress', 'submitted', 'completed', 'overdue'],
      default: 'pending',
    },

    // ── Submission ───────────────────────────────────────────
    submissionLink: { type: String },
    submissionNote: { type: String },
    adminFeedback:  { type: String },

    // ── Reminder Tracking ────────────────────────────────────
    remindersSent: {
      type: Number,
      default: 0,   // how many reminder emails have been sent
    },
    lastReminderAt: {
      type: Date,   // timestamp of last reminder email
    },
    reminderDisabled: {
      type: Boolean,
      default: false, // admin can stop reminders for a specific task
    },

    // ── Scheduled Auto-Assignment ────────────────────────────
    isScheduled:   { type: Boolean, default: false },   // was this created by a cron job?
    scheduledJobId:{ type: String },                    // reference to ScheduledJob
  },
  { timestamps: true }
);

module.exports = mongoose.model('Task', taskSchema);
