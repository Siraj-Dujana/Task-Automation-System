const express = require('express');
const router = express.Router();
const {
  createTask, getAllTasks, getTaskById,
  updateTask, deleteTask, getProgressOverview,
} = require('../controllers/taskController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.get('/progress',  protect, adminOnly, getProgressOverview); // must be before /:id
router.post('/',         protect, adminOnly, createTask);
router.get('/',          protect, getAllTasks);
router.get('/:id',       protect, getTaskById);
router.put('/:id',       protect, updateTask);
router.delete('/:id',    protect, adminOnly, deleteTask);

module.exports = router;
