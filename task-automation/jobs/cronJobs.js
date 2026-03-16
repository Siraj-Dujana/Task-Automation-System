const cron = require('node-cron');
const Task = require('../models/Task');
const ScheduledJob = require('../models/ScheduledJob');
const Notification = require('../models/Notification');
const User = require('../models/User');
const sendEmail = require('../config/email');
const {
  deadlineReminderEmail,
  overdueAlertEmail,
  taskAssignedEmail,
} = require('./emailTemplates');

// ── Helper: create notification + optionally send email ──────
const notify = async ({ userId, taskId, type, message, sendEmailFlag, emailOptions }) => {
  try {
    // 1. Save in-app notification
    await Notification.create({
      user: userId,
      task: taskId,
      type,
      message,
      emailSent: false,
    });

    // 2. Send email if enabled
    if (sendEmailFlag && emailOptions) {
      const user = await User.findById(userId);
      if (user && user.emailReminders) {
        const sent = await sendEmail(emailOptions);
        if (sent) {
          await Notification.findOneAndUpdate(
            { user: userId, task: taskId, type, message },
            { emailSent: true },
            { sort: { createdAt: -1 } }
          );
        }
      }
    }
  } catch (err) {
    console.error(`Notify error: ${err.message}`);
  }
};

// ────────────────────────────────────────────────────────────
//  JOB 1 — DEADLINE REMINDER
//  Runs every day at 8:00 AM
//  Sends reminders for tasks due in 1 day or 3 days
// ────────────────────────────────────────────────────────────
const startDeadlineReminderJob = () => {
  cron.schedule('0 8 * * *', async () => {
    console.log('⏰ [CRON] Running deadline reminder job...');

    const now = new Date();

    // Find tasks due in exactly 1 or 3 days that are not yet done
    const reminderWindows = [1, 3]; // days before deadline

    for (const daysLeft of reminderWindows) {
      const windowStart = new Date(now);
      windowStart.setDate(windowStart.getDate() + daysLeft);
      windowStart.setHours(0, 0, 0, 0);

      const windowEnd = new Date(windowStart);
      windowEnd.setHours(23, 59, 59, 999);

      const tasks = await Task.find({
        deadline: { $gte: windowStart, $lte: windowEnd },
        status: { $in: ['pending', 'in-progress'] },
        reminderDisabled: false,
      }).populate('assignedTo', 'name email emailReminders');

      for (const task of tasks) {
        const intern = task.assignedTo;
        if (!intern) continue;

        console.log(`  📧 Reminding ${intern.name} about "${task.title}" (${daysLeft} day(s) left)`);

        await notify({
          userId: intern._id,
          taskId: task._id,
          type: 'deadline_reminder',
          message: `Reminder: Task "${task.title}" is due in ${daysLeft} day(s).`,
          sendEmailFlag: true,
          emailOptions: {
            to: intern.email,
            subject: `⏰ Reminder: "${task.title}" is due in ${daysLeft} day(s)`,
            html: deadlineReminderEmail({
              internName: intern.name,
              taskTitle: task.title,
              deadline: task.deadline,
              daysLeft,
            }),
          },
        });

        // Update reminder tracking on the task
        task.remindersSent += 1;
        task.lastReminderAt = new Date();
        await task.save();
      }
    }

    console.log('  ✅ Deadline reminder job complete.');
  });

  console.log('✅ Deadline reminder job scheduled — runs daily at 8:00 AM');
};

// ────────────────────────────────────────────────────────────
//  JOB 2 — OVERDUE DETECTION
//  Runs every day at 9:00 AM
//  Marks tasks as overdue and alerts interns + logs for admins
// ────────────────────────────────────────────────────────────
const startOverdueDetectionJob = () => {
  cron.schedule('0 9 * * *', async () => {
    console.log('🚨 [CRON] Running overdue detection job...');

    const now = new Date();

    // Find tasks past their deadline that are still pending/in-progress
    const overdueTasks = await Task.find({
      deadline: { $lt: now },
      status: { $in: ['pending', 'in-progress'] },
    }).populate('assignedTo', 'name email emailReminders');

    for (const task of overdueTasks) {
      const intern = task.assignedTo;
      if (!intern) continue;

      console.log(`  🔴 Marking overdue: "${task.title}" — ${intern.name}`);

      // Update task status
      task.status = 'overdue';
      await task.save();

      // Notify intern
      await notify({
        userId: intern._id,
        taskId: task._id,
        type: 'overdue_alert',
        message: `Your task "${task.title}" is overdue! Please submit or contact your admin.`,
        sendEmailFlag: true,
        emailOptions: {
          to: intern.email,
          subject: `🚨 Overdue Task: "${task.title}"`,
          html: overdueAlertEmail({
            internName: intern.name,
            taskTitle: task.title,
            deadline: task.deadline,
          }),
        },
      });

      // Also notify all admins
      const admins = await User.find({ role: 'admin', isActive: true });
      for (const admin of admins) {
        await Notification.create({
          user: admin._id,
          task: task._id,
          type: 'overdue_alert',
          message: `Intern ${intern.name}'s task "${task.title}" is now overdue.`,
          emailSent: false,
        });
      }
    }

    console.log(`  ✅ Overdue detection complete. ${overdueTasks.length} task(s) marked overdue.`);
  });

  console.log('✅ Overdue detection job scheduled — runs daily at 9:00 AM');
};

// ────────────────────────────────────────────────────────────
//  JOB 3 — AUTO TASK ASSIGNMENT
//  Runs every minute to check ScheduledJob records
//  and fire cron expressions stored in the database
// ────────────────────────────────────────────────────────────
const startAutoAssignmentJob = () => {
  // This meta-job runs every minute and checks if any ScheduledJob
  // cron expression matches the current minute
  cron.schedule('* * * * *', async () => {
    const activeJobs = await ScheduledJob.find({ isActive: true })
      .populate('assignTo', 'name email emailReminders')
      .populate('createdBy', 'name');

    for (const job of activeJobs) {
      // Check if the cron expression matches right now
      const isTime = cron.validate(job.cronExpression) &&
        isCronDue(job.cronExpression);

      if (!isTime) continue;

      console.log(`🤖 [CRON] Auto-assigning task: "${job.name}" → ${job.assignTo.name}`);

      // Calculate deadline
      const deadline = new Date();
      deadline.setDate(deadline.getDate() + (job.deadlineDaysFromNow || 3));

      // Create the task
      const task = await Task.create({
        title: job.name,
        description: job.description,
        assignedTo: job.assignTo._id,
        assignedBy: job.createdBy._id,
        deadline,
        priority: job.priority,
        isScheduled: true,
        scheduledJobId: job._id.toString(),
      });

      // Notify intern
      await notify({
        userId: job.assignTo._id,
        taskId: task._id,
        type: 'task_assigned',
        message: `Auto-assigned task: "${job.name}". Due: ${deadline.toDateString()}`,
        sendEmailFlag: true,
        emailOptions: {
          to: job.assignTo.email,
          subject: `📋 New Task Assigned: "${job.name}"`,
          html: taskAssignedEmail({
            internName: job.assignTo.name,
            taskTitle: job.name,
            taskDescription: job.description,
            deadline,
            priority: job.priority,
          }),
        },
      });

      // Update job stats
      job.lastRunAt = new Date();
      job.totalRuns += 1;
      await job.save();
    }
  });

  console.log('✅ Auto-assignment job scheduled — checks every minute');
};

// ────────────────────────────────────────────────────────────
//  JOB 4 — WEEKLY PROGRESS SUMMARY (for Admins)
//  Runs every Monday at 7:00 AM
//  Logs a notification for admins with completion stats
// ────────────────────────────────────────────────────────────
const startWeeklyProgressSummaryJob = () => {
  cron.schedule('0 7 * * 1', async () => {
    console.log('📊 [CRON] Running weekly progress summary job...');

    const total      = await Task.countDocuments();
    const completed  = await Task.countDocuments({ status: 'completed' });
    const overdue    = await Task.countDocuments({ status: 'overdue' });
    const pending    = await Task.countDocuments({ status: { $in: ['pending', 'in-progress'] } });

    const message = `Weekly Summary — Total: ${total} | Completed: ${completed} | Overdue: ${overdue} | Pending: ${pending}`;

    const admins = await User.find({ role: 'admin', isActive: true });
    for (const admin of admins) {
      await Notification.create({
        user: admin._id,
        type: 'task_completed',
        message,
        emailSent: false,
      });
    }

    console.log(`  ✅ Weekly summary done — ${message}`);
  });

  console.log('✅ Weekly progress summary job scheduled — runs every Monday at 7:00 AM');
};

// ── Utility: Check if a cron expression is due right now ─────
// Compares the expression against current time (minute precision)
function isCronDue(expression) {
  try {
    const parts = expression.trim().split(/\s+/);
    if (parts.length !== 5) return false;

    const now = new Date();
    const [minute, hour, dayOfMonth, month, dayOfWeek] = parts;

    const match = (part, value) => {
      if (part === '*') return true;
      if (part.includes('/')) {
        const [, step] = part.split('/');
        return value % parseInt(step) === 0;
      }
      if (part.includes(',')) return part.split(',').map(Number).includes(value);
      return parseInt(part) === value;
    };

    return (
      match(minute,     now.getMinutes()) &&
      match(hour,       now.getHours()) &&
      match(dayOfMonth, now.getDate()) &&
      match(month,      now.getMonth() + 1) &&
      match(dayOfWeek,  now.getDay())
    );
  } catch {
    return false;
  }
}

// ── Start ALL cron jobs ──────────────────────────────────────
const startAllJobs = () => {
  console.log('\n🚀 Starting all cron jobs...');
  startDeadlineReminderJob();
  startOverdueDetectionJob();
  startAutoAssignmentJob();
  startWeeklyProgressSummaryJob();
  console.log('');
};

module.exports = { startAllJobs };
