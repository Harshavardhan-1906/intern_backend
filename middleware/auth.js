const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Student = require('../models/Student');

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'Access denied. No token provided.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    
    if (!user) {
      return res.status(401).json({ message: 'Invalid token.' });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token.' });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ message: 'Access denied. Admin only.' });
  }
  next();
};

const studentOnly = (req, res, next) => {
  if (req.user.role !== 'Student') {
    return res.status(403).json({ message: 'Access denied. Student only.' });
  }
  next();
};

// Middleware to check if student can access their own profile
const studentOwnershipCheck = async (req, res, next) => {
  try {
    if (req.user.role === 'Admin') {
      // Admin can access any student profile
      return next();
    }
    
    if (req.user.role === 'Student') {
      // Student can only access their own profile
      const studentId = req.params.id || req.params.studentId;
      
      if (studentId) {
        const student = await Student.findById(studentId);
        if (!student || student.userId.toString() !== req.user._id.toString()) {
          return res.status(403).json({ message: 'Access denied. You can only access your own profile.' });
        }
      }
      return next();
    }
    
    return res.status(403).json({ message: 'Access denied.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Middleware for admin or student owner access
const adminOrOwner = async (req, res, next) => {
  try {
    if (req.user.role === 'Admin') {
      return next();
    }
    
    if (req.user.role === 'Student') {
      const studentId = req.params.id || req.params.studentId;
      
      if (studentId) {
        const student = await Student.findById(studentId);
        if (!student || student.userId.toString() !== req.user._id.toString()) {
          return res.status(403).json({ message: 'Access denied. You can only access your own profile.' });
        }
      }
      return next();
    }
    
    return res.status(403).json({ message: 'Access denied.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Validation middleware for student profile creation
const validateStudentProfile = (req, res, next) => {
  const requiredFields = [
    'firstName', 'lastName', 'email', 'phone', 'dateOfBirth', 'gender',
    'address', 'emergencyContact', 'academic', 'studentId'
  ];
  
  const missingFields = requiredFields.filter(field => !req.body[field]);
  
  if (missingFields.length > 0) {
    return res.status(400).json({
      message: 'Missing required fields',
      missingFields
    });
  }
  
  // Validate nested required fields
  const addressFields = ['street', 'city', 'state', 'zipCode'];
  const missingAddressFields = addressFields.filter(field => !req.body.address[field]);
  
  if (missingAddressFields.length > 0) {
    return res.status(400).json({
      message: 'Missing required address fields',
      missingFields: missingAddressFields
    });
  }
  
  const emergencyContactFields = ['name', 'relationship', 'phone'];
  const missingEmergencyFields = emergencyContactFields.filter(field => !req.body.emergencyContact[field]);
  
  if (missingEmergencyFields.length > 0) {
    return res.status(400).json({
      message: 'Missing required emergency contact fields',
      missingFields: missingEmergencyFields
    });
  }
  
  const academicFields = ['course', 'branch', 'semester', 'year', 'rollNumber', 'admissionDate', 'expectedGraduation'];
  const missingAcademicFields = academicFields.filter(field => !req.body.academic[field]);
  
  if (missingAcademicFields.length > 0) {
    return res.status(400).json({
      message: 'Missing required academic fields',
      missingFields: missingAcademicFields
    });
  }
  
  next();
};

module.exports = { 
  auth, 
  adminOnly, 
  studentOnly, 
  studentOwnershipCheck, 
  adminOrOwner,
  validateStudentProfile
};