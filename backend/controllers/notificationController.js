const Notification = require('../models/Notification');
const { validationResult } = require('express-validator');

// Create Notification
exports.createNotification = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const notification = await Notification.create({
      ...req.body,
      createdBy: req.user.id
    });

    res.status(201).json({
      status: 'success',
      data: { notification }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error creating notification',
      error: error.message
    });
  }
};

// Get All Notifications for User
exports.getUserNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({
      $or: [
        { targetUsers: req.user.id },
        { targetRoles: req.user.role }
      ],
      expiresAt: { $gt: new Date() }
    })
    .populate('createdBy', 'name')
    .populate('relatedExam', 'title date')
    .sort('-createdAt');

    res.status(200).json({
      status: 'success',
      data: { notifications }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error fetching notifications',
      error: error.message
    });
  }
};

// Mark Notification as Read
exports.markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    
    if (!notification) {
      return res.status(404).json({
        status: 'error',
        message: 'Notification not found'
      });
    }

    // Check if already read
    const alreadyRead = notification.readBy.some(
      read => read.user.toString() === req.user.id
    );

    if (!alreadyRead) {
      notification.readBy.push({
        user: req.user.id,
        readAt: new Date()
      });

      await notification.save();
    }

    res.status(200).json({
      status: 'success',
      message: 'Notification marked as read'
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error marking notification as read',
      error: error.message
    });
  }
};

// Delete Notification
exports.deleteNotification = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    
    if (!notification) {
      return res.status(404).json({
        status: 'error',
        message: 'Notification not found'
      });
    }

    // Only admin or creator can delete notification
    if (req.user.role !== 'admin' && 
        notification.createdBy.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to delete this notification'
      });
    }

    await notification.remove();

    res.status(200).json({
      status: 'success',
      message: 'Notification deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error deleting notification',
      error: error.message
    });
  }
};

// Get Unread Count
exports.getUnreadCount = async (req, res) => {
  try {
    const notifications = await Notification.find({
      $or: [
        { targetUsers: req.user.id },
        { targetRoles: req.user.role }
      ],
      'readBy.user': { $ne: req.user.id },
      expiresAt: { $gt: new Date() }
    });

    res.status(200).json({
      status: 'success',
      data: {
        unreadCount: notifications.length
      }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error getting unread count',
      error: error.message
    });
  }
};