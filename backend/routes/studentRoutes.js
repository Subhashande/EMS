const express = require('express');
const router = express.Router();
const { getStudentProfile, updateStudentProfile , createStudent} = require('../controllers/studentController');
const { protect, restrictTo } = require('../middleware/auth');
const upload = require('../middleware/uploadMiddleware'); // ⬅️ NEW

// Only students can access their profile
router.get('/me', protect, restrictTo('student'), getStudentProfile);

router.put(
  '/me',
  protect,
  restrictTo('student'),
  upload.single('profileImage'), // ⬅️ Handles profile image file upload
  updateStudentProfile
);

// Admin can create students
router.post(
  '/',
  protect,
  restrictTo('admin'),
  upload.single('profileImage'),
  createStudent
);

module.exports = router;
