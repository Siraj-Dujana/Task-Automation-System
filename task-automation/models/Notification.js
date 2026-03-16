const mongoose = require('mongoose');

// Stores every notification sent to an intern (email or in-app)
const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
    },
    type: {
      type: String,
      enum: [
        'task_assigned',    // new task assigned
        'deadline_reminder',// reminder before deadline
        'overdue_alert',    // task is past deadline
        'task_completed',   // intern completed a task
        'feedback_given',   // admin gave feedback
      ],
      required: true,
    },
    message:  { type: String, required: true },
    isRead:   { type: Boolean, default: false },
    emailSent:{ type: Boolean, default: false }, // was an email also sent?
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notification', notificationSchema);
