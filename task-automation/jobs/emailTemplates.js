// ── Beautiful HTML email templates ──────────────────────────

const baseStyle = `
  font-family: Arial, sans-serif;
  max-width: 600px;
  margin: 0 auto;
  background: #f9f9f9;
  border-radius: 8px;
  overflow: hidden;
`;

const headerStyle = (color) => `
  background: ${color};
  padding: 24px 32px;
  color: white;
`;

const bodyStyle = `
  padding: 24px 32px;
  background: #ffffff;
  color: #333333;
`;

const footerStyle = `
  padding: 16px 32px;
  background: #f0f0f0;
  font-size: 12px;
  color: #888888;
  text-align: center;
`;

// ── Task Assigned ────────────────────────────────────────────
const taskAssignedEmail = ({ internName, taskTitle, taskDescription, deadline, priority }) => `
<div style="${baseStyle}">
  <div style="${headerStyle('#1a73e8')}">
    <h2 style="margin:0">📋 New Task Assigned</h2>
  </div>
  <div style="${bodyStyle}">
    <p>Hi <strong>${internName}</strong>,</p>
    <p>You have been assigned a new task. Please review the details below:</p>
    <table style="width:100%; border-collapse:collapse; margin:16px 0;">
      <tr><td style="padding:8px; background:#f5f5f5; font-weight:bold; width:140px;">Task</td>
          <td style="padding:8px; border-bottom:1px solid #eee;">${taskTitle}</td></tr>
      <tr><td style="padding:8px; background:#f5f5f5; font-weight:bold;">Description</td>
          <td style="padding:8px; border-bottom:1px solid #eee;">${taskDescription || 'N/A'}</td></tr>
      <tr><td style="padding:8px; background:#f5f5f5; font-weight:bold;">Deadline</td>
          <td style="padding:8px; border-bottom:1px solid #eee; color:#e53935;">${new Date(deadline).toDateString()}</td></tr>
      <tr><td style="padding:8px; background:#f5f5f5; font-weight:bold;">Priority</td>
          <td style="padding:8px;">${priority.toUpperCase()}</td></tr>
    </table>
    <p>Log in to your dashboard to get started. Good luck! 💪</p>
  </div>
  <div style="${footerStyle}">Intern Tracker System — Automated Notification</div>
</div>`;

// ── Deadline Reminder ────────────────────────────────────────
const deadlineReminderEmail = ({ internName, taskTitle, deadline, daysLeft }) => `
<div style="${baseStyle}">
  <div style="${headerStyle('#f57c00')}">
    <h2 style="margin:0">⏰ Task Deadline Reminder</h2>
  </div>
  <div style="${bodyStyle}">
    <p>Hi <strong>${internName}</strong>,</p>
    <p>This is a friendly reminder that your task deadline is approaching!</p>
    <table style="width:100%; border-collapse:collapse; margin:16px 0;">
      <tr><td style="padding:8px; background:#fff3e0; font-weight:bold; width:140px;">Task</td>
          <td style="padding:8px; border-bottom:1px solid #eee;">${taskTitle}</td></tr>
      <tr><td style="padding:8px; background:#fff3e0; font-weight:bold;">Deadline</td>
          <td style="padding:8px; border-bottom:1px solid #eee; color:#e53935;">${new Date(deadline).toDateString()}</td></tr>
      <tr><td style="padding:8px; background:#fff3e0; font-weight:bold;">Time Left</td>
          <td style="padding:8px; font-weight:bold; color:#f57c00;">${daysLeft} day(s) remaining</td></tr>
    </table>
    <p>Please make sure to submit your work before the deadline. You've got this! 🚀</p>
  </div>
  <div style="${footerStyle}">Intern Tracker System — Automated Reminder</div>
</div>`;

// ── Overdue Alert ────────────────────────────────────────────
const overdueAlertEmail = ({ internName, taskTitle, deadline }) => `
<div style="${baseStyle}">
  <div style="${headerStyle('#c62828')}">
    <h2 style="margin:0">🚨 Task Overdue Alert</h2>
  </div>
  <div style="${bodyStyle}">
    <p>Hi <strong>${internName}</strong>,</p>
    <p>Your task is <strong style="color:#c62828;">past its deadline</strong> and has been marked as overdue.</p>
    <table style="width:100%; border-collapse:collapse; margin:16px 0;">
      <tr><td style="padding:8px; background:#ffebee; font-weight:bold; width:140px;">Task</td>
          <td style="padding:8px; border-bottom:1px solid #eee;">${taskTitle}</td></tr>
      <tr><td style="padding:8px; background:#ffebee; font-weight:bold;">Was Due On</td>
          <td style="padding:8px; color:#c62828;">${new Date(deadline).toDateString()}</td></tr>
    </table>
    <p>Please submit your work or contact your admin immediately. ⚠️</p>
  </div>
  <div style="${footerStyle}">Intern Tracker System — Automated Alert</div>
</div>`;

// ── Feedback Given ───────────────────────────────────────────
const feedbackEmail = ({ internName, taskTitle, feedback, status }) => `
<div style="${baseStyle}">
  <div style="${headerStyle('#2e7d32')}">
    <h2 style="margin:0">✅ Feedback Received on Your Task</h2>
  </div>
  <div style="${bodyStyle}">
    <p>Hi <strong>${internName}</strong>,</p>
    <p>Your admin has reviewed your submission and provided feedback:</p>
    <table style="width:100%; border-collapse:collapse; margin:16px 0;">
      <tr><td style="padding:8px; background:#e8f5e9; font-weight:bold; width:140px;">Task</td>
          <td style="padding:8px; border-bottom:1px solid #eee;">${taskTitle}</td></tr>
      <tr><td style="padding:8px; background:#e8f5e9; font-weight:bold;">Status</td>
          <td style="padding:8px; border-bottom:1px solid #eee;">${status.toUpperCase()}</td></tr>
      <tr><td style="padding:8px; background:#e8f5e9; font-weight:bold;">Feedback</td>
          <td style="padding:8px;">${feedback}</td></tr>
    </table>
    <p>Keep up the great work! 🌟</p>
  </div>
  <div style="${footerStyle}">Intern Tracker System — Automated Notification</div>
</div>`;

module.exports = {
  taskAssignedEmail,
  deadlineReminderEmail,
  overdueAlertEmail,
  feedbackEmail,
};
