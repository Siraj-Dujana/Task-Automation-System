const Task = require('../models/Task');
const Notification = require('../models/Notification');
const User = require('../models/User');
const sendEmail = require('../config/email');
const { taskAssignedEmail, feedbackEmail } = require('../jobs/emailTemplates');

// ── Helper ───────────────────────────────────────────────────
const notify = async ({ userId, taskId, type, message, emailOptions }) => {
  const user = await User.findById(userId);
  const notification = await Notification.create({ user: userId, task: taskId, type, message });

  if (user && user.emailReminders && emailOptions) {
    const sent = await sendEmail(emailOptions);
    if (sent) { notification.emailSent = true; await notification.save(); }
  }
};

// @desc   Create & assign a task (admin)
// @route  POST /api/tasks
const createTask = async (req, res) => {
  try {
    const { title, description, assignedTo, deadline, priority } = req.body;

    const task = await Task.create({
      title, description, assignedTo,
      assignedBy: req.user._id,
      deadline, priority,
    });

    const intern = await User.findById(assignedTo);
    if (intern) {
      await notify({
        userId: intern._id,
        taskId: task._id,
        type: 'task_assigned',
        message: `You have been assigned a new task: "${title}". Due: ${new Date(deadline).toDateString()}`,
        emailOptions: {
          to: intern.email,
          subject: `📋 New Task: "${title}"`,
          html: taskAssignedEmail({ internName: intern.name, taskTitle: title, taskDescription: description, deadline, priority }),
        },
      });
    }

    res.status(201).json({ success: true, message: 'Task created & intern notified', data: task });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Get all tasks (admin = all, intern = own)
// @route  GET /api/tasks
const getAllTasks = async (req, res) => {
  try {
    const { status, priority } = req.query;
    const query = req.user.role === 'admin' ? {} : { assignedTo: req.user._id };
    if (status)   query.status = status;
    if (priority) query.priority = priority;

    const tasks = await Task.find(query)
      .populate('assignedTo', 'name email department')
      .populate('assignedBy', 'name')
      .sort({ deadline: 1 });

    res.json({ success: true, count: tasks.length, data: tasks });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Get single task
// @route  GET /api/tasks/:id
const getTaskById = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name');

    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    if (req.user.role === 'intern' && task.assignedTo._id.toString() !== req.user._id.toString())
      return res.status(403).json({ success: false, message: 'Not authorized' });

    res.json({ success: true, data: task });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Submit task (intern) or give feedback (admin)
// @route  PUT /api/tasks/:id
const updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id).populate('assignedTo', 'name email emailReminders');
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    if (req.user.role === 'intern') {
      if (task.assignedTo._id.toString() !== req.user._id.toString())
        return res.status(403).json({ success: false, message: 'Not authorized' });
      task.submissionLink = req.body.submissionLink || task.submissionLink;
      task.submissionNote = req.body.submissionNote || task.submissionNote;
      task.status = 'submitted';

      // Notify admins of submission
      const admins = await User.find({ role: 'admin', isActive: true });
      for (const admin of admins) {
        await Notification.create({
          user: admin._id, task: task._id, type: 'task_completed',
          message: `${req.user.name} submitted task: "${task.title}"`,
        });
      }
    } else {
      // Admin update
      const { title, description, deadline, priority, status, adminFeedback, reminderDisabled } = req.body;
      if (title)             task.title = title;
      if (description)       task.description = description;
      if (deadline)          task.deadline = deadline;
      if (priority)          task.priority = priority;
      if (status)            task.status = status;
      if (reminderDisabled !== undefined) task.reminderDisabled = reminderDisabled;

      if (adminFeedback) {
        task.adminFeedback = adminFeedback;
        // Email intern with feedback
        await notify({
          userId: task.assignedTo._id,
          taskId: task._id,
          type: 'feedback_given',
          message: `Feedback on "${task.title}": ${adminFeedback}`,
          emailOptions: {
            to: task.assignedTo.email,
            subject: `✅ Feedback on "${task.title}"`,
            html: feedbackEmail({
              internName: task.assignedTo.name,
              taskTitle: task.title,
              feedback: adminFeedback,
              status: status || task.status,
            }),
          },
        });
      }
    }

    await task.save();
    res.json({ success: true, message: 'Task updated', data: task });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Delete task
// @route  DELETE /api/tasks/:id
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    res.json({ success: true, message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Admin progress overview — grouped stats per intern
// @route  GET /api/tasks/progress
const getProgressOverview = async (req, res) => {
  try {
    const stats = await Task.aggregate([
      {
        $group: {
          _id: '$assignedTo',
          total:     { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          overdue:   { $sum: { $cond: [{ $eq: ['$status', 'overdue'] }, 1, 0] } },
          submitted: { $sum: { $cond: [{ $eq: ['$status', 'submitted'] }, 1, 0] } },
          pending:   { $sum: { $cond: [{ $in: ['$status', ['pending', 'in-progress']] }, 1, 0] } },
        },
      },
      {
        $lookup: {
          from: 'users', localField: '_id', foreignField: '_id', as: 'intern',
        },
      },
      { $unwind: '$intern' },
      {
        $project: {
          internName:       '$intern.name',
          internEmail:      '$intern.email',
          internDepartment: '$intern.department',
          total: 1, completed: 1, overdue: 1, submitted: 1, pending: 1,
          completionRate: {
            $cond: [
              { $eq: ['$total', 0] }, 0,
              { $multiply: [{ $divide: ['$completed', '$total'] }, 100] },
            ],
          },
        },
      },
      { $sort: { completionRate: -1 } },
    ]);

    res.json({ success: true, count: stats.length, data: stats });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { createTask, getAllTasks, getTaskById, updateTask, deleteTask, getProgressOverview };
