const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.protect = async (req, res, next) => {
  try {
    // 1) Get token from header
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        status: 'error',
        message: 'You are not logged in. Please log in to get access.'
      });
    }

    // 2) Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3) Check if user still exists
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        status: 'error',
        message: 'The user belonging to this token no longer exists.'
      });
    }

    // 4) Grant access to protected route
    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({
      status: 'error',
      message: 'Invalid token or authorization error'
    });
  }
};

// Restrict access to specific roles
exports.restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to perform this action'
      });
    }
    next();
  };
};

// Middleware to check if parent is accessing their child's data
exports.checkParentAccess = async (req, res, next) => {
  try {
    if (req.user.role !== 'parent') return next();
    
    const studentId = req.params.studentId || req.body.studentId;
    if (!studentId) {
      return res.status(400).json({
        status: 'error',
        message: 'Student ID is required'
      });
    }

    const student = await User.findById(studentId);
    if (!student || student._id.toString() !== req.user.parentOf.toString()) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only access your child\'s information'
      });
    }

    req.student = student;
    next();
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error checking parent access'
    });
  }
};