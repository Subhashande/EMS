const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  questionText: {
    type: String,
    required: true
  },
  options: [{
    text: String,
    isCorrect: Boolean
  }],
  marks: {
    type: Number,
    required: true,
    default: 1
  },
  questionType: {
    type: String,
    enum: ['multiple-choice', 'short-answer', 'long-answer'],
    default: 'multiple-choice'
  }
});

const examSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  duration: {
    type: Number, // in minutes
    required: true
  },
  startTime: {
    type: String,
    required: true
  },
  venue: {
    type: String,
    required: true
  },
  totalMarks: {
    type: Number,
    required: true
  },
  department: {
    type: String,
    required: true
  },
  semester: {
    type: String,
    required: true
  },
  applicants: [{
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    hallTicket: {
      number: String,
      qrCode: String,
      generated: {
        type: Boolean,
        default: false
      }
    },
    roomAssigned: {
      type: String,
      default: null
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    }
  }],
  invigilators: [{
    invigilator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    room: String,
    status: {
      type: String,
      enum: ['assigned', 'accepted', 'rejected'],
      default: 'assigned'
    }
  }],
  questions: [questionSchema],
  
  results: [{
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    marks: Number,
    grade: String,
    remarks: String,
    answers: [{
      questionId: mongoose.Schema.Types.ObjectId,
      selectedOption: Number,
      textAnswer: String,
      isCorrect: Boolean,
      marksAwarded: Number
    }],
    submittedAt: {
      type: Date,
      default: null
    }
  }],
  status: {
    type: String,
    enum: ['scheduled', 'ongoing', 'completed', 'cancelled'],
    default: 'scheduled'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt timestamp before saving
examSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

const Exam = mongoose.model('Exam', examSchema);

module.exports = Exam;