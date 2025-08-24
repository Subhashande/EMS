const User = require('../models/User');
const Exam = require('../models/Exam');

// Create Student
exports.createStudent = async (req, res) => {
  try {
    const { name, email, password, department, studentId } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) return res.status(400).json({ message: 'Email already registered' });

    const student = await User.create({
      name,
      email,
      password,
      role: 'student',
      department,
      studentId,
    });

    res.status(201).json({ message: 'Student created successfully', student });
  } catch (err) {
    res.status(500).json({ message: 'Server error while creating student', error: err.message });
  }
};

// ✅ Create Invigilator (Fixed Response)
exports.createInvigilator = async (req, res) => {
  try {
    const { name, email, password, department } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) return res.status(400).json({ message: 'Email already registered' });

    const invigilator = await User.create({
      name,
      email,
      password,
      role: 'invigilator',
      department,
    });

    res.status(201).json({ message: 'Invigilator created successfully', invigilator });
  } catch (err) {
    res.status(500).json({ message: 'Server error while creating invigilator', error: err.message });
  }
};

// Create Parent
// Create Parent
exports.createParent = async (req, res) => {
  try {
    const { name, email, password, studentId } = req.body;

    // Step 1: Check if parent email already exists
    const userExists = await User.findOne({ email });
    if (userExists) return res.status(400).json({ message: 'Email already registered' });

    // Step 2: Find student using studentId
    const student = await User.findOne({ studentId, role: 'student' });
    if (!student) return res.status(404).json({ message: 'Student not found' });

    // Step 3: Create parent and link via student._id
    const parent = await User.create({
      name,
      email,
      password,
      role: 'parent',
      parentOf: student._id, // Mongo ObjectId reference
    });

    res.status(201).json({ message: 'Parent created successfully', parent });
  } catch (err) {
    console.error('❌ Error while creating parent:', err);
    res.status(500).json({ message: 'Server error while creating parent', error: err.message });
  }
};


// Create Exam
exports.createExam = async (req, res) => {
  try {
    const { 
      title, 
      description, 
      date, 
      duration, 
      startTime, 
      venue, 
      totalMarks, 
      department, 
      semester, 
      status 
    } = req.body;

    // Validate required fields
    const requiredFields = ['title', 'description', 'date', 'duration', 'startTime', 'venue', 'totalMarks', 'department', 'semester'];
    const missingFields = requiredFields.filter(field => !req.body[field]);
    
    if (missingFields.length > 0) {
      return res.status(400).json({ 
        message: `Missing required fields: ${missingFields.join(', ')}`,
        error: 'Validation Error' 
      });
    }

    const exam = await Exam.create({
      title,
      description,
      date,
      duration,
      startTime,
      venue,
      totalMarks,
      department,
      semester,
      status: status || 'scheduled',
      createdBy: req.user._id // Add the admin who created the exam
    });

    res.status(201).json({ message: 'Exam created successfully', exam });
  } catch (err) {
    console.error('Error creating exam:', err);
    res.status(500).json({ message: 'Server error while creating exam', error: err.message });
  }
};

// Get all students
exports.getStudents = async (req, res) => {
  try {
    const students = await User.find({ role: 'student' }).select('-password');
    res.status(200).json(students);
  } catch (err) {
    res.status(500).json({ message: 'Server error while fetching students', error: err.message });
  }
};

// Delete a student
exports.deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;
    
    const student = await User.findById(id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    if (student.role !== 'student') {
      return res.status(400).json({ message: 'User is not a student' });
    }
    
    await User.findByIdAndDelete(id);
    res.status(200).json({ message: 'Student deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error while deleting student', error: err.message });
  }
};

// Get all invigilators (teachers)
exports.getInvigilators = async (req, res) => {
  try {
    const invigilators = await User.find({ role: 'invigilator' }).select('-password');
    res.status(200).json(invigilators);
  } catch (err) {
    res.status(500).json({ message: 'Server error while fetching invigilators', error: err.message });
  }
};

// Get all parents
exports.getParents = async (req, res) => {
  try {
    const parents = await User.find({ role: 'parent' }).select('-password').populate('parentOf', 'name email studentId');
    res.status(200).json(parents);
  } catch (err) {
    res.status(500).json({ message: 'Server error while fetching parents', error: err.message });
  }
};

// Get all exams
exports.getExams = async (req, res) => {
  try {
    const exams = await Exam.find();
    res.status(200).json(exams);
  } catch (err) {
    res.status(500).json({ message: 'Server error while fetching exams', error: err.message });
  }
};

exports.deleteTeacher = async (req, res) => {
  await User.findByIdAndDelete(req.params.id);
  res.json({ message: 'Teacher deleted' });
};

exports.deleteParent = async (req, res) => {
  await User.findByIdAndDelete(req.params.id);
  res.json({ message: 'Parent deleted' });
};

exports.deleteExam = async (req, res) => {
  await Exam.findByIdAndDelete(req.params.id);
  res.json({ message: 'Exam deleted' });
};