const express = require('express');
const { body } = require('express-validator');
const examController = require('../controllers/examController');
const { protect, restrictTo, checkParentAccess } = require('../middleware/auth');

const router = express.Router();

// 🔐 All routes require authentication
router.use(protect);

// ✅ Exam validation middleware
const examValidation = [
  body('title').trim().notEmpty().withMessage('Exam title is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('date').isISO8601().withMessage('Valid date is required'),
  body('duration').isNumeric().withMessage('Duration must be a number'),
  body('startTime').notEmpty().withMessage('Start time is required'),
  body('venue').notEmpty().withMessage('Venue is required'),
  body('totalMarks').isNumeric().withMessage('Total marks must be a number'),
  body('department').notEmpty().withMessage('Department is required'),
  body('semester').notEmpty().withMessage('Semester is required')
];

const resultValidation = [
  body('results').isArray().withMessage('Results must be an array'),
  body('results.*.student').notEmpty().withMessage('Student ID is required'),
  body('results.*.marks').isNumeric().withMessage('Marks must be a number'),
  body('results.*.grade').notEmpty().withMessage('Grade is required')
];

// ✅ Routes

// Create exam (for admin only)
router.post('/create', restrictTo('admin'), examValidation, examController.createExam);

// Get all exams
router.get('/', examController.getAllExams);

// Get exam by ID
router.get('/:id', examController.getExamById);

// Apply for exam (for students)
router.post('/:id/apply', restrictTo('student'), examController.applyForExam);

// Generate hall ticket (student + approved only)
router.get('/:examId/hallticket/:studentId', restrictTo('admin', 'student'), examController.generateHallTicket);

// Upload results
router.post('/:examId/results', restrictTo('admin', 'invigilator'), resultValidation, examController.uploadResults);

// Assign invigilator
router.post('/:examId/assign-invigilator', restrictTo('admin'), examController.assignInvigilator);

// Get results for an exam
router.get('/:id/results', restrictTo('admin', 'invigilator', 'parent'), examController.getExamResults);

// Download exam report as Excel (admin/invigilator)
router.get('/:examId/report/download', restrictTo('admin', 'invigilator'), examController.downloadExamReport);

// Get exams assigned to logged-in invigilator
router.get('/invigilator/assigned', restrictTo('invigilator'), examController.getExamsForInvigilator);

// ✅ Get exams available to a student
router.get('/available', restrictTo('student'), examController.getAvailableExams);

// Get student exam stats and calendar data
router.get('/student/stats', restrictTo('student'), examController.getStudentExamStats);

module.exports = router;
