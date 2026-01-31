const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  // Link to User account
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  
  // Personal Information
  studentId: {
    type: String,
    required: true,
    unique: true
  },
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  lastName: {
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
  phone: {
    type: String,
    required: true
  },
  dateOfBirth: {
    type: Date,
    required: true
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other'],
    required: true
  },
  
  // Address Information
  address: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    zipCode: { type: String, required: true },
    country: { type: String, required: true, default: 'India' }
  },
  
  // Emergency Contact
  emergencyContact: {
    name: { type: String, required: true },
    relationship: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String }
  },
  
  // Academic Information
  academic: {
    course: { type: String, required: true },
    branch: { type: String, required: true },
    semester: { type: Number, required: true, min: 1, max: 8 },
    year: { type: Number, required: true },
    rollNumber: { type: String, required: true, unique: true },
    admissionDate: { type: Date, required: true },
    expectedGraduation: { type: Date, required: true }
  },
  
  // Academic Performance
  performance: {
    currentGPA: { type: Number, min: 0, max: 10, default: 0 },
    totalCredits: { type: Number, default: 0 },
    completedCredits: { type: Number, default: 0 },
    attendance: { type: Number, min: 0, max: 100, default: 0 }
  },
  
  // Profile Image
  profileImage: {
    type: String,
    default: null
  },
  
  // Status
  status: {
    type: String,
    enum: ['Active', 'Inactive', 'Suspended', 'Graduated'],
    default: 'Active'
  },
  
  // Course Assignments
  courses: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course'
  }],
  
  // Additional Information
  bloodGroup: {
    type: String,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
  },
  nationality: {
    type: String,
    default: 'Indian'
  },
  religion: String,
  category: {
    type: String,
    enum: ['General', 'OBC', 'SC', 'ST', 'Other']
  },
  
  // Parent/Guardian Information
  guardian: {
    fatherName: String,
    fatherOccupation: String,
    fatherPhone: String,
    motherName: String,
    motherOccupation: String,
    motherPhone: String,
    guardianName: String,
    guardianRelation: String,
    guardianPhone: String,
    annualIncome: Number
  }
}, { 
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for full name
studentSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for age calculation
studentSchema.virtual('age').get(function() {
  if (!this.dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(this.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
});

// Index for better query performance
studentSchema.index({ studentId: 1 });
studentSchema.index({ email: 1 });
studentSchema.index({ 'academic.rollNumber': 1 });
studentSchema.index({ userId: 1 });

module.exports = mongoose.model('Student', studentSchema);