const express = require("express");
const router = express.Router();

const User = require("../models/User");
const Exam = require("../models/Exam");

// GET /api/dashboard/stats
router.get("/stats", async (req, res) => {
  try {
    const totalStudents = await User.countDocuments({ role: "student" });
    const totalTeachers = await User.countDocuments({ role: "teacher" });
    const totalParents = await User.countDocuments({ role: "parent" });
    const totalExams = await Exam.countDocuments();

    res.json({
      totalStudents,
      totalTeachers,
      totalExams,
      totalParents
    });
  } catch (err) {
    console.error("Error fetching dashboard stats:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
