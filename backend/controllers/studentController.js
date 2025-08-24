const User = require('../models/User');
const path = require('path');
const fs = require('fs');

// GET: Student Profile
exports.getStudentProfile = async (req, res) => {
  try {
    const student = await User.findById(req.user.id).select('-password');
    if (!student) return res.status(404).json({ message: 'Student not found' });
    res.status(200).json(student);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching profile', error: err.message });
  }
};

// PUT: Update Profile with file upload
exports.updateStudentProfile = async (req, res) => {
  try {
    const {
      name,
      email,
      department,
      phone,
      altPhone,
      studentId,
      dob,
      address,
      personalEmail,
      parentMobile,
      linkedin
    } = req.body;

    const updates = {
      name,
      email,
      department,
      phone,
      altPhone,
      studentId,
      dob,
      address,
      personalEmail,
      parentMobile,
      linkedin
    };

    // Handle profile image upload
    if (req.file) {
      const filePath = `/uploads/${req.file.filename}`;
      updates.profileImage = filePath;

      // Optional: delete old image if it exists
      const existingUser = await User.findById(req.user.id);
      if (existingUser.profileImage) {
        const oldPath = path.join(__dirname, '..', existingUser.profileImage);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
    }

    const student = await User.findByIdAndUpdate(req.user.id, updates, {
      new: true,
      runValidators: true
    }).select('-password');

    res.status(200).json({ message: 'Profile updated successfully', student });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error updating profile', error: err.message });
  }
};

// POST: Add New Student (Admin creates student)
exports.createStudent = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      department,
      phone,
      altPhone,
      studentId,
      dob,
      address,
      personalEmail,
      parentMobile,
      linkedin
    } = req.body;

    // check if email already exists
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: 'Student with this email already exists' });
    }

    const newStudent = new User({
      name,
      email,
      password, // make sure you hash password in User model pre-save hook
      department,
      phone,
      altPhone,
      studentId,
      dob,
      address,
      personalEmail,
      parentMobile,
      linkedin,
      role: 'student' // mark role
    });

    // Handle profile image if uploaded
    if (req.file) {
      newStudent.profileImage = `/uploads/${req.file.filename}`;
    }

    await newStudent.save();

    res.status(201).json({ message: 'Student created successfully', student: newStudent });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error creating student', error: err.message });
  }
};
