const express = require('express');
const router = express.Router();
const {
  createScheduledJob, getAllScheduledJobs,
  updateScheduledJob, deleteScheduledJob, getPresets,
} = require('../controllers/scheduledJobController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.get('/presets',  protect, adminOnly, getPresets);
router.post('/',        protect, adminOnly, createScheduledJob);
router.get('/',         protect, adminOnly, getAllScheduledJobs);
router.put('/:id',      protect, adminOnly, updateScheduledJob);
router.delete('/:id',   protect, adminOnly, deleteScheduledJob);

module.exports = router;
