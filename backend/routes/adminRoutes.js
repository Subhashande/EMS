const express = require('express');
const router = express.Router();
const {
  createStudent,
  createInvigilator,
  createParent,
  createExam,
  getStudents,
  getInvigilators,   // ✅ corrected
  getParents,
  getExams,
  deleteStudent,
  deleteTeacher,
  deleteParent,
  deleteExam
} = require('../controllers/adminController');

const { protect, restrictTo } = require('../middleware/auth');

// ===== CREATE =====
router.post('/create-student', protect, restrictTo('admin'), createStudent);
router.post('/create-invigilator', protect, restrictTo('admin'), createInvigilator);
router.post('/create-parent', protect, restrictTo('admin'), createParent);
router.post('/create-exam', protect, restrictTo('admin'), createExam);

// ===== GET =====
router.get('/students', protect, restrictTo('admin'), getStudents);
router.get('/teachers', protect, restrictTo('admin'), getInvigilators); // ✅ teachers = invigilators
router.get('/parents', protect, restrictTo('admin'), getParents);
router.get('/exams', protect, restrictTo('admin'), getExams);

// ===== DELETE =====
router.delete('/delete-student/:id', protect, restrictTo('admin'), deleteStudent);
router.delete('/delete-teacher/:id', protect, restrictTo('admin'), deleteTeacher);
router.delete('/delete-parent/:id', protect, restrictTo('admin'), deleteParent);
router.delete('/delete-exam/:id', protect, restrictTo('admin'), deleteExam);

module.exports = router;
