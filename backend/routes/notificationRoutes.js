const express = require('express');
const { body } = require('express-validator');
const notificationController = require('../controllers/notificationController');
const { protect, restrictTo } = require('../middleware/auth');

const router = express.Router();

// Validation middleware
const notificationValidation = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('message').notEmpty().withMessage('Message is required'),
  body('type')
    .isIn(['exam', 'result', 'general', 'hallticket'])
    .withMessage('Invalid notification type'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Invalid priority level'),
  body('targetUsers')
    .optional()
    .isArray()
    .withMessage('Target users must be an array'),
  body('targetRoles')
    .optional()
    .isArray()
    .withMessage('Target roles must be an array')
    .custom((roles) => {
      const validRoles = ['admin', 'student', 'invigilator', 'parent'];
      return roles.every((role) => validRoles.includes(role));
    })
    .withMessage('Invalid role in target roles')
];

// ✅ Middleware to protect all notification routes
router.use(protect);

// ✅ Place specific route BEFORE dynamic `/:id`
router.get('/unread', notificationController.getUnreadCount);

// ✅ Create and Get Notifications (admin + self)
router
  .route('/')
  .post(
    restrictTo('admin'),
    notificationValidation,
    notificationController.createNotification
  )
  .get(notificationController.getUserNotifications);

// ✅ Dynamic ID-based routes - must come LAST
router
  .route('/:id')
  .post(notificationController.markAsRead)
  .delete(
    restrictTo('admin'),
    notificationController.deleteNotification
  );

module.exports = router;
