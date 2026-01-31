const express = require('express');
const { auth, adminOnly, adminOrOwner } = require('../middleware/auth');
const Marks = require('../models/Marks');
const Student = require('../models/Student');
const Course = require('../models/Course');

const router = express.Router();

// Admin: Add marks for a student
router.post('/', auth, adminOnly, async (req, res) => {
  try {
    const { studentId, courseId, examType, marksObtained, totalMarks, semester, academicYear, remarks } = req.body;

    // Verify student and course exist
    const student = await Student.findById(studentId);
    const course = await Course.findById(courseId);
    
    if (!student) return res.status(404).json({ message: 'Student not found' });
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const marks = new Marks({
      student: studentId,
      course: courseId,
      examType,
      marksObtained,
      totalMarks,
      semester,
      academicYear,
      remarks
    });

    await marks.save();
    await marks.populate(['student', 'course']);
    
    res.status(201).json({ message: 'Marks added successfully', marks });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Marks already exist for this student, course, and exam type' });
    }
    res.status(500).json({ message: error.message });
  }
});

// Admin: Update marks
router.put('/:id', auth, adminOnly, async (req, res) => {
  try {
    const { marksObtained, totalMarks, remarks } = req.body;
    
    const marks = await Marks.findByIdAndUpdate(
      req.params.id,
      { marksObtained, totalMarks, remarks },
      { new: true, runValidators: true }
    ).populate(['student', 'course']);

    if (!marks) return res.status(404).json({ message: 'Marks not found' });
    
    res.json({ message: 'Marks updated successfully', marks });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Admin: Get all marks with filters
router.get('/admin/all', auth, adminOnly, async (req, res) => {
  try {
    const { semester, academicYear, courseId, examType } = req.query;
    const filter = {};
    
    if (semester) filter.semester = semester;
    if (academicYear) filter.academicYear = academicYear;
    if (courseId) filter.course = courseId;
    if (examType) filter.examType = examType;

    const marks = await Marks.find(filter)
      .populate('student', 'firstName lastName studentId academic.rollNumber')
      .populate('course', 'name code')
      .sort({ createdAt: -1 });

    res.json({ marks });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Student: Get own marks
router.get('/student/:studentId', auth, adminOrOwner, async (req, res) => {
  try {
    const { semester, courseId } = req.query;
    const filter = { student: req.params.studentId };
    
    if (semester) filter.semester = semester;
    if (courseId) filter.course = courseId;

    const marks = await Marks.find(filter)
      .populate('course', 'name code credits')
      .sort({ semester: -1, createdAt: -1 });

    res.json({ marks });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get marks by course
router.get('/course/:courseId', auth, adminOnly, async (req, res) => {
  try {
    const { semester, examType } = req.query;
    const filter = { course: req.params.courseId };
    
    if (semester) filter.semester = semester;
    if (examType) filter.examType = examType;

    const marks = await Marks.find(filter)
      .populate('student', 'firstName lastName studentId academic.rollNumber')
      .sort({ marksObtained: -1 });

    res.json({ marks });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Admin: Delete marks
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    const marks = await Marks.findByIdAndDelete(req.params.id);
    if (!marks) return res.status(404).json({ message: 'Marks not found' });
    
    res.json({ message: 'Marks deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;