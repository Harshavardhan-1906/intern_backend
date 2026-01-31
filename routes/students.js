const express = require('express');
const { auth, adminOnly, studentOnly } = require('../middleware/auth');
const Student = require('../models/Student');
const User = require('../models/User');

const router = express.Router();

// ==================== STUDENT ROUTES ====================

// Student Dashboard
router.get('/dashboard', auth, studentOnly, async (req, res) => {
  try {
    const student = await Student.findOne({ userId: req.user._id })
      .populate('userId', 'name email role');
    
    if (!student) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    res.json({
      message: `Welcome ${req.user.name}`,
      student: {
        id: student._id,
        fullName: student.fullName,
        studentId: student.studentId,
        course: student.academic.course,
        semester: student.academic.semester,
        currentGPA: student.performance.currentGPA,
        attendance: student.performance.attendance,
        status: student.status
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get Student's Own Profile
router.get('/profile', auth, studentOnly, async (req, res) => {
  try {
    const student = await Student.findOne({ userId: req.user._id })
      .populate('userId', 'name email role');
    
    if (!student) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    res.json({
      message: 'Student profile retrieved successfully',
      student
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update Student's Own Profile (Limited fields)
router.put('/profile', auth, studentOnly, async (req, res) => {
  try {
    const allowedUpdates = [
      'phone', 'address', 'emergencyContact', 'bloodGroup', 
      'religion', 'guardian', 'profileImage'
    ];
    
    const updates = {};
    Object.keys(req.body).forEach(key => {
      if (allowedUpdates.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    const student = await Student.findOneAndUpdate(
      { userId: req.user._id },
      updates,
      { new: true, runValidators: true }
    ).populate('userId', 'name email role');

    if (!student) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    res.json({
      message: 'Profile updated successfully',
      student
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Get Student's Assigned Courses
router.get('/courses', auth, studentOnly, async (req, res) => {
  try {
    const student = await Student.findOne({ userId: req.user._id })
      .populate('courses', 'name code description credits instructor');
    
    if (!student) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    res.json({
      message: 'Assigned courses retrieved successfully',
      courses: student.courses
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ==================== ADMIN ROUTES ====================

// Get All Students (Admin Only)
router.get('/all', auth, adminOnly, async (req, res) => {
  try {
    const { page = 1, limit = 10, search, course, status, semester } = req.query;
    
    // Build filter object
    const filter = {};
    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { studentId: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { 'academic.rollNumber': { $regex: search, $options: 'i' } }
      ];
    }
    if (course) filter['academic.course'] = course;
    if (status) filter.status = status;
    if (semester) filter['academic.semester'] = parseInt(semester);

    const students = await Student.find(filter)
      .populate('userId', 'name email role')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await Student.countDocuments(filter);

    res.json({
      message: 'Students retrieved successfully',
      students,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get Single Student by ID with Courses (Admin Only)
router.get('/:id', auth, adminOnly, async (req, res) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate('userId', 'name email role')
      .populate('courses', 'name code description credits instructor');
    
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json({
      message: 'Student retrieved successfully',
      student
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create New Student Profile (Admin Only)
router.post('/create', auth, adminOnly, async (req, res) => {
  try {
    const {
      // User account data
      email, password, name,
      // Student profile data
      studentId, firstName, lastName, phone, dateOfBirth, gender,
      address, emergencyContact, academic, bloodGroup, nationality,
      religion, category, guardian
    } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    // Check if student ID already exists
    const existingStudent = await Student.findOne({ studentId });
    if (existingStudent) {
      return res.status(400).json({ message: 'Student ID already exists' });
    }

    // Create user account
    const user = new User({
      email,
      password,
      name: name || `${firstName} ${lastName}`,
      role: 'Student'
    });
    await user.save();

    // Create student profile
    const student = new Student({
      userId: user._id,
      studentId,
      firstName,
      lastName,
      email,
      phone,
      dateOfBirth,
      gender,
      address,
      emergencyContact,
      academic,
      bloodGroup,
      nationality,
      religion,
      category,
      guardian
    });

    await student.save();
    await student.populate('userId', 'name email role');

    res.status(201).json({
      message: 'Student created successfully',
      student
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update Student Profile (Admin Only)
router.put('/:id', auth, adminOnly, async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('userId', 'name email role');

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json({
      message: 'Student updated successfully',
      student
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Delete Student Profile (Admin Only)
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Delete user account as well
    await User.findByIdAndDelete(student.userId);
    await Student.findByIdAndDelete(req.params.id);

    res.json({ message: 'Student deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update Student Status (Admin Only)
router.patch('/:id/status', auth, adminOnly, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['Active', 'Inactive', 'Suspended', 'Graduated'];
    
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate('userId', 'name email role');

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json({
      message: 'Student status updated successfully',
      student
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update Student Performance (Admin Only)
router.patch('/:id/performance', auth, adminOnly, async (req, res) => {
  try {
    const { currentGPA, totalCredits, completedCredits, attendance } = req.body;
    
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { 
        'performance.currentGPA': currentGPA,
        'performance.totalCredits': totalCredits,
        'performance.completedCredits': completedCredits,
        'performance.attendance': attendance
      },
      { new: true }
    ).populate('userId', 'name email role');

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json({
      message: 'Student performance updated successfully',
      student
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Get Students Statistics (Admin Only)
router.get('/stats/overview', auth, adminOnly, async (req, res) => {
  try {
    const totalStudents = await Student.countDocuments();
    const activeStudents = await Student.countDocuments({ status: 'Active' });
    const inactiveStudents = await Student.countDocuments({ status: 'Inactive' });
    const suspendedStudents = await Student.countDocuments({ status: 'Suspended' });
    const graduatedStudents = await Student.countDocuments({ status: 'Graduated' });
    
    // Course-wise distribution
    const courseStats = await Student.aggregate([
      { $group: { _id: '$academic.course', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Semester-wise distribution
    const semesterStats = await Student.aggregate([
      { $group: { _id: '$academic.semester', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      message: 'Statistics retrieved successfully',
      stats: {
        total: totalStudents,
        active: activeStudents,
        inactive: inactiveStudents,
        suspended: suspendedStudents,
        graduated: graduatedStudents,
        courseDistribution: courseStats,
        semesterDistribution: semesterStats
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;