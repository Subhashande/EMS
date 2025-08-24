const Exam = require('../models/Exam');
const User = require('../models/User');
const Notification = require('../models/Notification');
const mongoose = require('mongoose');
const QRCode = require('qrcode');
const { validationResult } = require('express-validator');

// Create Exam
exports.createExam = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Add default questions if not provided
    let examData = { ...req.body };
    
    if (!examData.questions || examData.questions.length === 0) {
      // Add some default questions for testing
      examData.questions = [
        {
          questionText: 'What is the capital of France?',
          options: [
            { text: 'London', isCorrect: false },
            { text: 'Paris', isCorrect: true },
            { text: 'Berlin', isCorrect: false },
            { text: 'Madrid', isCorrect: false }
          ],
          marks: 1,
          questionType: 'multiple-choice'
        },
        {
          questionText: 'Explain the concept of Object-Oriented Programming.',
          options: [],
          marks: 5,
          questionType: 'long-answer'
        },
        {
          questionText: 'What is 2 + 2?',
          options: [
            { text: '3', isCorrect: false },
            { text: '4', isCorrect: true },
            { text: '5', isCorrect: false },
            { text: '22', isCorrect: false }
          ],
          marks: 1,
          questionType: 'multiple-choice'
        }
      ];
    }

    const exam = await Exam.create({
      ...examData,
      createdBy: req.user.id
    });

    // Create notification for students
    await Notification.create({
      title: `New Exam: ${exam.title}`,
      message: `A new exam has been scheduled for ${exam.date}`,
      type: 'exam',
      targetRoles: ['student'],
      relatedExam: exam._id,
      createdBy: req.user.id
    });

    res.status(201).json({
      status: 'success',
      data: { exam }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error creating exam',
      error: error.message
    });
  }
};

// Get All Exams
exports.getAllExams = async (req, res) => {
  try {
    const exams = await Exam.find()
      .populate('createdBy', 'name')
      .populate('applicants.student', 'name studentId')
      .populate('invigilators.invigilator', 'name');

    res.status(200).json({
      status: 'success',
      data: { exams }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error fetching exams',
      error: error.message
    });
  }
};

// Get Exam by ID
exports.getExamById = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id)
      .populate('createdBy', 'name')
      .populate('applicants.student', 'name studentId')
      .populate('invigilators.invigilator', 'name');

    if (!exam) {
      return res.status(404).json({
        status: 'error',
        message: 'Exam not found'
      });
    }

    res.status(200).json({
      status: 'success',
      data: { exam }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error fetching exam',
      error: error.message
    });
  }
};

// Apply for Exam
exports.applyForExam = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) {
      return res.status(404).json({
        status: 'error',
        message: 'Exam not found'
      });
    }

    // Check if already applied
    const alreadyApplied = exam.applicants.some(
      applicant => applicant.student.toString() === req.user.id
    );

    if (alreadyApplied) {
      return res.status(400).json({
        status: 'error',
        message: 'Already applied for this exam'
      });
    }

    exam.applicants.push({
      student: req.user.id,
      status: 'pending'
    });

    await exam.save();

    res.status(200).json({
      status: 'success',
      message: 'Successfully applied for exam'
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error applying for exam',
      error: error.message
    });
  }
};

// Generate Hall Ticket
exports.generateHallTicket = async (req, res) => {
  try {
    const { examId, studentId } = req.params;

    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({
        status: 'error',
        message: 'Exam not found'
      });
    }

    const applicant = exam.applicants.find(
      app => app.student.toString() === studentId && app.status === 'approved'
    );

    if (!applicant) {
      return res.status(404).json({
        status: 'error',
        message: 'Approved application not found'
      });
    }

    // Generate hall ticket number
    const hallTicketNumber = `HT${exam._id.toString().slice(-4)}${studentId.slice(-4)}`;
    
    // Generate QR code
    const qrData = JSON.stringify({
      examId: exam._id,
      studentId,
      hallTicketNumber
    });

    const qrCode = await QRCode.toDataURL(qrData);

    // Update applicant with hall ticket details
    applicant.hallTicket = {
      number: hallTicketNumber,
      qrCode,
      generated: true
    };

    await exam.save();

    // Create notification
    await Notification.create({
      title: 'Hall Ticket Generated',
      message: `Your hall ticket for ${exam.title} has been generated`,
      type: 'hallticket',
      targetUsers: [studentId],
      relatedExam: exam._id,
      createdBy: req.user.id
    });

    res.status(200).json({
      status: 'success',
      data: {
        hallTicket: applicant.hallTicket
      }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error generating hall ticket',
      error: error.message
    });
  }
};

// Upload Results
exports.uploadResults = async (req, res) => {
  try {
    const { examId } = req.params;
    const { results } = req.body;

    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({
        status: 'error',
        message: 'Exam not found'
      });
    }

    // Update results
    exam.results = results;
    exam.status = 'completed';
    await exam.save();

    // Create notifications for students
    const notifications = results.map(result => ({
      title: 'Exam Results Published',
      message: `Results for ${exam.title} have been published`,
      type: 'result',
      targetUsers: [result.student],
      relatedExam: exam._id,
      createdBy: req.user.id
    }));

    await Notification.insertMany(notifications);

    res.status(200).json({
      status: 'success',
      message: 'Results uploaded successfully'
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error uploading results',
      error: error.message
    });
  }
};

// Assign Invigilator
exports.assignInvigilator = async (req, res) => {
  try {
    const { examId } = req.params;
    const { invigilatorId, room } = req.body;

    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({
        status: 'error',
        message: 'Exam not found'
      });
    }

    // Check if invigilator exists
    const invigilator = await User.findOne({
      _id: invigilatorId,
      role: 'invigilator'
    });

    if (!invigilator) {
      return res.status(404).json({
        status: 'error',
        message: 'Invigilator not found'
      });
    }

    // Add invigilator assignment
    exam.invigilators.push({
      invigilator: invigilatorId,
      room,
      status: 'assigned'
    });

    await exam.save();

    // Create notification for invigilator
    await Notification.create({
      title: 'Exam Duty Assigned',
      message: `You have been assigned to invigilate ${exam.title} in room ${room}`,
      type: 'exam',
      targetUsers: [invigilatorId],
      relatedExam: exam._id,
      createdBy: req.user.id
    });

    res.status(200).json({
      status: 'success',
      message: 'Invigilator assigned successfully'
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error assigning invigilator',
      error: error.message
    });
  }
};
exports.addExam = async (req, res) => {
  try {
    const exam = await Exam.create(req.body);
    res.status(201).json({ message: 'Exam created', exam });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create exam', error: error.message });
  }
};

// Get Exam Results by Exam ID
exports.getExamResults = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id).populate('students.student', 'name email');
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }
    res.status(200).json({ students: exam.students });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch exam results', error: error.message });
  }
};
// Get exams assigned to the current invigilator
exports.getExamsForInvigilator = async (req, res) => {
  try {
    const exams = await Exam.find({ 'invigilators.invigilator': req.user.id })
      .populate('applicants.student', 'name studentId')
      .populate('results.student', 'name studentId')
      .sort({ date: -1 });

    res.status(200).json({
      status: 'success',
      data: { exams }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch invigilator exams',
      error: error.message
    });
  }
};
const ExcelJS = require('exceljs');

exports.downloadExamReport = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.examId)
      .populate('results.student', 'name studentId email');

    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(`${exam.title} Report`);

    sheet.columns = [
      { header: 'Student ID', key: 'studentId', width: 20 },
      { header: 'Name', key: 'name', width: 25 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Marks', key: 'marks', width: 15 },
      { header: 'Grade', key: 'grade', width: 10 },
      { header: 'Remarks', key: 'remarks', width: 30 }
    ];

    exam.results.forEach(result => {
      sheet.addRow({
        studentId: result.student.studentId,
        name: result.student.name,
        email: result.student.email,
        marks: result.marks,
        grade: result.grade,
        remarks: result.remarks || ''
      });
    });

    res.setHeader(
      'Content-Disposition',
      `attachment; filename=${exam.title.replace(/\s/g, '_')}_Report.xlsx`
    );
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error generating report',
      error: error.message
    });
  }
};

// ✅ Get exams available to a student (filtered by department and semester)
exports.getAvailableExams = async (req, res) => {
  try {
    const { department, semester } = req.user;
    
    // Build query dynamically to handle missing fields
    const query = { status: 'scheduled' };
    
    // Only add department/semester to query if they exist
    if (department) query.department = department;
    if (semester) query.semester = semester;
    
    console.log('Fetching exams with query:', query);
    
    const exams = await Exam.find(query).sort({ date: 1 });

    res.status(200).json({
      status: 'success',
      data: { exams }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch available exams',
      error: error.message
    });
  }
};

// Get student exam stats and calendar data
exports.getStudentExamStats = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { department, semester } = req.user;
    
    // Build query dynamically to handle missing fields
    const baseQuery = {};
    if (department) baseQuery.department = department;
    if (semester) baseQuery.semester = semester;
    
    // Get upcoming exams (scheduled)
    const upcomingExams = await Exam.find({
      ...baseQuery,
      status: 'scheduled',
      date: { $gte: new Date() }
    }).sort({ date: 1 });
    
    // Get finished exams (completed)
    const finishedExams = await Exam.find({
      ...baseQuery,
      status: 'completed'
    }).sort({ date: -1 });
    
    // Get attempted exams (where student has submitted answers)
    const attemptedExams = await Exam.find({
      'submissions.student': studentId
    });
    
    // Get missed exams (past exams that student didn't attempt)
    const pastExams = await Exam.find({
      ...baseQuery,
      status: 'completed',
      date: { $lt: new Date() },
      'submissions.student': { $ne: studentId }
    });
    
    // Calculate stats
    const stats = {
      total: upcomingExams.length + finishedExams.length,
      upcoming: upcomingExams.length,
      finished: finishedExams.length,
      attempted: attemptedExams.length,
      missed: pastExams.length
    };
    
    res.status(200).json({
      status: 'success',
      data: {
        stats,
        upcomingExams,
        finishedExams
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch exam statistics',
      error: error.message
    });
  }
};

// Get exam with questions for students to start the exam
exports.getExamWithQuestions = async (req, res) => {
  try {
    const examId = req.params.id;
    const studentId = req.user.id;

    // Find the exam and check if student is eligible
    const exam = await Exam.findById(examId);
    
    if (!exam) {
      return res.status(404).json({
        status: 'error',
        message: 'Exam not found'
      });
    }

    // Check if exam is scheduled or ongoing
    if (exam.status !== 'scheduled' && exam.status !== 'ongoing') {
      return res.status(400).json({
        status: 'error',
        message: `Cannot start exam with status: ${exam.status}`
      });
    }

    // Check if student is in the same department and semester
    const student = await User.findById(studentId);
    if (student.department !== exam.department || student.semester !== exam.semester) {
      return res.status(403).json({
        status: 'error',
        message: 'You are not eligible for this exam'
      });
    }

    // Check if student has already submitted the exam
    const hasSubmitted = exam.results.some(result => 
      result.student.toString() === studentId && result.submittedAt !== null
    );

    if (hasSubmitted) {
      return res.status(400).json({
        status: 'error',
        message: 'You have already submitted this exam'
      });
    }

    // Update exam status to ongoing if it's scheduled
    if (exam.status === 'scheduled') {
      exam.status = 'ongoing';
      await exam.save();
    }

    // Prepare exam data for student
    const examData = {
      _id: exam._id,
      title: exam.title,
      description: exam.description,
      duration: exam.duration,
      totalMarks: exam.totalMarks,
      questions: exam.questions.map(q => ({
        _id: q._id,
        questionText: q.questionText,
        options: q.options.map(opt => ({ _id: opt._id, text: opt.text })), // Remove isCorrect flag
        marks: q.marks,
        questionType: q.questionType
      }))
    };

    res.status(200).json({
      status: 'success',
      data: { exam: examData }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch exam questions',
      error: error.message
    });
  }
};

// Submit exam answers
exports.submitExamAnswers = async (req, res) => {
  try {
    const examId = req.params.id;
    const studentId = req.user.id;
    const { answers } = req.body;

    if (!answers || !Array.isArray(answers)) {
      return res.status(400).json({
        status: 'error',
        message: 'Answers must be provided as an array'
      });
    }

    const exam = await Exam.findById(examId);
    
    if (!exam) {
      return res.status(404).json({
        status: 'error',
        message: 'Exam not found'
      });
    }

    // Check if exam is ongoing
    if (exam.status !== 'ongoing') {
      return res.status(400).json({
        status: 'error',
        message: `Cannot submit answers for exam with status: ${exam.status}`
      });
    }

    // Check if student has already submitted
    const existingSubmissionIndex = exam.submissions.findIndex(submission => 
      submission.student.toString() === studentId
    );

    if (existingSubmissionIndex !== -1) {
      return res.status(400).json({
        status: 'error',
        message: 'You have already submitted this exam'
      });
    }

    // Process answers and calculate marks
    let totalMarksAwarded = 0;
    const processedAnswers = [];

    for (const answer of answers) {
      const question = exam.questions.id(answer.questionId);
      
      if (!question) continue;
      
      let isCorrect = false;
      let marksAwarded = 0;
      
      // For multiple choice questions
      if (question.questionType === 'multiple-choice' && answer.selectedOption !== undefined) {
        const correctOption = question.options.findIndex(opt => opt.isCorrect);
        isCorrect = (answer.selectedOption === correctOption);
        marksAwarded = isCorrect ? question.marks : 0;
      }
      // For text-based answers (short/long), will be graded manually later
      else if (['short-answer', 'long-answer'].includes(question.questionType) && answer.textAnswer) {
        // Text answers need manual grading, so we just store them
        isCorrect = null;
        marksAwarded = null;
      }
      
      processedAnswers.push({
        questionId: answer.questionId,
        selectedOption: answer.selectedOption,
        textAnswer: answer.textAnswer,
        isCorrect,
        marksAwarded
      });
      
      if (marksAwarded !== null) {
        totalMarksAwarded += marksAwarded;
      }
    }

    // Add to submissions array
    exam.submissions.push({
      student: studentId,
      answers: answers.map(a => ({
        questionId: a.questionId,
        selectedOption: a.selectedOption,
        textAnswer: a.textAnswer
      })),
      marksAwarded: totalMarksAwarded,
      submittedAt: new Date()
    });

    // Also update results for backward compatibility
    const existingResultIndex = exam.results.findIndex(result => 
      result.student.toString() === studentId
    );

    if (existingResultIndex !== -1) {
      // Update existing result
      exam.results[existingResultIndex].answers = processedAnswers;
      exam.results[existingResultIndex].marks = totalMarksAwarded;
      exam.results[existingResultIndex].submittedAt = new Date();
    } else {
      // Create new result
      exam.results.push({
        student: studentId,
        marks: totalMarksAwarded,
        answers: processedAnswers,
        submittedAt: new Date()
      });
    }

    await exam.save();

    // Create notification for the student
    await Notification.create({
      title: `Exam Submitted: ${exam.title}`,
      message: `You have successfully submitted your answers for ${exam.title}`,
      type: 'exam',
      targetUsers: [studentId],
      relatedExam: exam._id
    });

    res.status(200).json({
      status: 'success',
      message: 'Exam answers submitted successfully',
      data: {
        marksAwarded: totalMarksAwarded,
        totalMarks: exam.totalMarks
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to submit exam answers',
      error: error.message
    });
  }
};
