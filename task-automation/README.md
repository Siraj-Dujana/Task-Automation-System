# ⚙️ Intern Task Automation — Backend API

A Node.js + Express + MongoDB backend that automates intern task assignment and sends email reminders using **node-cron** and **Nodemailer**.

---

## 📁 Project Structure

```
task-automation/
├── config/
│   ├── db.js                       # MongoDB connection
│   └── email.js                    # Nodemailer transporter
├── controllers/
│   ├── authController.js           # Register, Login, Me
│   ├── taskController.js           # Task CRUD + progress overview
│   ├── scheduledJobController.js   # Auto-assignment rules (admin)
│   └── notificationController.js  # In-app notifications
├── jobs/
│   ├── cronJobs.js                 # ⭐ All 4 cron jobs
│   └── emailTemplates.js          # HTML email templates
├── middleware/
│   └── authMiddleware.js          # JWT auth + admin guard
├── models/
│   ├── User.js                    # User schema
│   ├── Task.js                    # Task schema (with reminder fields)
│   ├── ScheduledJob.js            # Auto-assignment rules schema
│   └── Notification.js           # In-app notification log
├── routes/
│   ├── authRoutes.js
│   ├── taskRoutes.js
│   ├── scheduledJobRoutes.js
│   └── notificationRoutes.js
├── .env.example
├── package.json
└── server.js
```

---

## ⚙️ Setup & Run

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Fill in: MONGO_URI, JWT_SECRET, and Gmail credentials

# 3. Start server
npm run dev      # development (nodemon)
npm start        # production
```

Server: `http://localhost:5000`

> Cron jobs start automatically when the server starts. You'll see logs in the console.

---

## 📧 Email Setup (Gmail)

1. Go to your Google Account → Security → **App Passwords**
2. Generate a password for "Mail"
3. Use that password as `EMAIL_PASS` in `.env`

```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=you@gmail.com
EMAIL_PASS=xxxx xxxx xxxx xxxx
EMAIL_FROM=Intern Tracker <you@gmail.com>
```

---

## 🤖 Cron Jobs (The Core Feature)

4 jobs run automatically in the background:

| Job | Schedule | What it does |
|-----|----------|--------------|
| **Deadline Reminder** | Daily at 8:00 AM | Emails interns whose tasks are due in 1 or 3 days |
| **Overdue Detection** | Daily at 9:00 AM | Marks overdue tasks, emails interns + notifies admins |
| **Auto Assignment** | Every minute (checks DB) | Creates tasks from ScheduledJob records on their cron schedule |
| **Weekly Summary** | Every Monday 7:00 AM | Sends admins a completion stats notification |

---

## 📡 API Endpoints

### Auth
| Method | Endpoint           | Description           |
|--------|--------------------|-----------------------|
| POST   | /api/auth/register | Register user         |
| POST   | /api/auth/login    | Login, get token      |
| GET    | /api/auth/me       | Get current user      |

**Register Body:**
```json
{
  "name": "Ali Hassan",
  "email": "ali@gmail.com",
  "password": "123456",
  "role": "intern",
  "department": "Engineering"
}
```

---

### Tasks
| Method | Endpoint              | Access       | Description                          |
|--------|-----------------------|--------------|--------------------------------------|
| POST   | /api/tasks            | Admin        | Assign task → triggers email to intern |
| GET    | /api/tasks            | Both         | Admin sees all, intern sees own       |
| GET    | /api/tasks/:id        | Both         | Single task detail                    |
| PUT    | /api/tasks/:id        | Both         | Intern submits / Admin gives feedback |
| DELETE | /api/tasks/:id        | Admin        | Delete task                           |
| GET    | /api/tasks/progress   | Admin        | 📊 Progress stats per intern          |

**Create Task Body (Admin):**
```json
{
  "title": "Build Login Page",
  "description": "Create a responsive login form with validation",
  "assignedTo": "<intern_user_id>",
  "deadline": "2025-08-10",
  "priority": "high"
}
```
> ✅ Intern receives an email notification automatically.

**Submit Task Body (Intern):**
```json
{
  "submissionLink": "https://github.com/ali/login-page",
  "submissionNote": "Done! Added form validation and mobile responsiveness."
}
```

**Give Feedback Body (Admin):**
```json
{
  "status": "completed",
  "adminFeedback": "Excellent work! Clean code and great UI."
}
```
> ✅ Intern receives feedback email automatically.

**Filter Tasks:**
```
GET /api/tasks?status=overdue
GET /api/tasks?priority=high
GET /api/tasks?status=pending&priority=medium
```

---

### 📊 Progress Overview (Admin only)
```
GET /api/tasks/progress
```

**Response:**
```json
{
  "data": [
    {
      "internName": "Ali Hassan",
      "internDepartment": "Engineering",
      "total": 10,
      "completed": 7,
      "overdue": 1,
      "submitted": 1,
      "pending": 1,
      "completionRate": 70
    }
  ]
}
```

---

### Scheduled Jobs (Auto-Assignment)
| Method | Endpoint                    | Description                          |
|--------|-----------------------------|--------------------------------------|
| GET    | /api/scheduled-jobs/presets | List available schedule presets      |
| POST   | /api/scheduled-jobs         | Create an auto-assignment rule       |
| GET    | /api/scheduled-jobs         | List all scheduled jobs              |
| PUT    | /api/scheduled-jobs/:id     | Update / toggle active               |
| DELETE | /api/scheduled-jobs/:id     | Delete a scheduled job               |

**Create Scheduled Job Body:**
```json
{
  "name": "Weekly Status Report",
  "description": "Submit a brief report of your weekly progress",
  "assignTo": "<intern_user_id>",
  "preset": "every-monday-9am",
  "priority": "medium",
  "deadlineDaysFromNow": 2
}
```

**Or use a custom cron expression:**
```json
{
  "name": "Daily Standup Notes",
  "assignTo": "<intern_user_id>",
  "cronExpression": "0 9 * * 1-5",
  "priority": "low",
  "deadlineDaysFromNow": 1
}
```

**Available Presets:**
| Key | Expression | Label |
|-----|-----------|-------|
| every-day-9am | `0 9 * * *` | Every day at 9:00 AM |
| every-monday-9am | `0 9 * * 1` | Every Monday at 9:00 AM |
| every-friday-5pm | `0 17 * * 5` | Every Friday at 5:00 PM |
| every-weekday-9am | `0 9 * * 1-5` | Every Weekday at 9:00 AM |
| first-of-month-9am | `0 9 1 * *` | First of every month at 9:00 AM |

---

### Notifications (In-App)
| Method | Endpoint                     | Description                |
|--------|------------------------------|----------------------------|
| GET    | /api/notifications           | Get all your notifications |
| PUT    | /api/notifications/read-all  | Mark all as read           |
| PUT    | /api/notifications/:id/read  | Mark one as read           |
| DELETE | /api/notifications/:id       | Delete a notification      |

**Response includes unread count:**
```json
{
  "unreadCount": 3,
  "count": 12,
  "data": [...]
}
```

---

## 📬 Email Types Sent Automatically

| Trigger | Who gets it | Template |
|---------|-------------|----------|
| Task assigned (manual or auto) | Intern | Blue header, task details |
| 3 days before deadline | Intern | Orange header, countdown |
| 1 day before deadline | Intern | Orange header, urgent |
| Task goes overdue | Intern | Red header, alert |
| Admin gives feedback | Intern | Green header, feedback |

---

## 🛠️ Tech Stack

| Tool        | Purpose                        |
|-------------|--------------------------------|
| Node.js     | Runtime                        |
| Express.js  | Web framework                  |
| MongoDB     | Database                       |
| Mongoose    | ODM                            |
| node-cron   | Cron job scheduling            |
| Nodemailer  | Email sending (Gmail / SMTP)   |
| JWT         | Authentication                 |
| bcryptjs    | Password hashing               |
