const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false
    },
    role: {
      type: String,
      enum: ['admin', 'student', 'invigilator', 'parent'],
      default: 'student'
    },
    studentId: {
      type: String
    },
    department: {
      type: String
    },
    phone: {
      type: String
    },
    altPhone: {
      type: String
    },
    parentOf: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    dob: {
      type: Date
    },
    profileImage: {
      type: String
    },
    address: {
      type: String
    },
    personalEmail: {
      type: String
    },
    parentMobile: {
      type: String
    },
    linkedin: {
      type: String
    }
  },
  { timestamps: true }
);

// 🔒 Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// 🔐 Compare passwords
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
