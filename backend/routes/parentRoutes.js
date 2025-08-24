// routes/parentRoutes.js

const express = require('express');
const router = express.Router();
const { getLinkedStudent } = require('../controllers/parentController');
const { protect, restrictTo, checkParentAccess } = require('../middleware/auth');


router.get('/student', protect, getLinkedStudent); // GET /api/parent/student

module.exports = router;
