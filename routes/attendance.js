const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Course = require('../models/Course');
const { auth } = require('../middleware/auth');

// Admin: Mark attendance for students
router.post('/mark', auth, async (req, res) => {
  try {
    const { courseId, date, attendanceRecords } = req.body;

    // Validate course exists
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const attendanceDate = new Date(date);
    const results = [];

    for (const record of attendanceRecords) {
      const { studentId, status } = record;

      // Check if attendance already exists
      const existingAttendance = await Attendance.findOne({
        student: studentId,
        course: courseId,
        date: attendanceDate
      });

      if (existingAttendance) {
        // Update existing attendance
        existingAttendance.status = status;
        existingAttendance.markedBy = req.user.id;
        await existingAttendance.save();
        results.push({ studentId, status: 'updated' });
      } else {
        // Create new attendance record
        const attendance = new Attendance({
          student: studentId,
          course: courseId,
          date: attendanceDate,
          status,
          markedBy: req.user.id
        });
        await attendance.save();
        results.push({ studentId, status: 'created' });
      }
    }

    res.json({ message: 'Attendance marked successfully', results });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get recent attendance records for admin dashboard
router.get('/recent', auth, async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    
    const attendance = await Attendance.find({})
      .populate('student', 'firstName lastName studentId')
      .populate('course', 'name code')
      .sort({ date: -1, createdAt: -1 })
      .limit(parseInt(limit));

    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get attendance for a specific course and date
router.get('/course/:courseId/date/:date', auth, async (req, res) => {
  try {
    const { courseId, date } = req.params;
    
    const attendance = await Attendance.find({
      course: courseId,
      date: new Date(date)
    }).populate('student', 'firstName lastName studentId');

    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Student: Get own attendance records
router.get('/student/:studentId', auth, async (req, res) => {
  try {
    const { studentId } = req.params;
    const { courseId, startDate, endDate } = req.query;

    let query = { student: studentId };
    
    if (courseId) query.course = courseId;
    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const attendance = await Attendance.find(query)
      .populate('course', 'name code')
      .sort({ date: -1 });

    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Student: Get attendance percentage
router.get('/student/:studentId/percentage', auth, async (req, res) => {
  try {
    const { studentId } = req.params;
    const { courseId } = req.query;

    let query = { student: studentId };
    if (courseId) query.course = courseId;

    const totalRecords = await Attendance.countDocuments(query);
    const presentRecords = await Attendance.countDocuments({
      ...query,
      status: { $in: ['Present', 'Late'] }
    });

    const percentage = totalRecords > 0 ? (presentRecords / totalRecords) * 100 : 0;

    res.json({
      totalClasses: totalRecords,
      attendedClasses: presentRecords,
      percentage: Math.round(percentage * 100) / 100
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get students for a course (for attendance marking)
router.get('/course/:courseId/students', auth, async (req, res) => {
  try {
    const { courseId } = req.params;
    
    const students = await Student.find({ courses: courseId })
      .select('firstName lastName studentId email')
      .sort({ firstName: 1 });

    res.json(students);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;