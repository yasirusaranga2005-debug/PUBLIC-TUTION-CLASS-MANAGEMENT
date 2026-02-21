// ===== Dashboard Routes =====
const express = require('express');
const router = express.Router();
const { getDB } = require('../db/database');
const { authenticate } = require('../middleware/auth');

router.get('/admin', authenticate, (req, res) => {
  const db = getDB();
  const studentCount = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'student'").get().c;
  const teacherCount = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'teacher'").get().c;
  const courseCount = db.prepare("SELECT COUNT(*) as c FROM courses WHERE status = 'active'").get().c;
  const enrollmentCount = db.prepare('SELECT COUNT(*) as c FROM enrollments').get().c;
  const revenue = db.prepare('SELECT COALESCE(SUM(c.fee), 0) as total FROM enrollments e JOIN courses c ON c.id = e.course_id').get().total;
  const activities = db.prepare('SELECT * FROM activities ORDER BY created_at DESC LIMIT 5').all();
  const teachers = db.prepare("SELECT u.id, u.name, u.avatar, u.subject, (SELECT COUNT(*) FROM courses c WHERE c.teacher_id = u.id) as course_count FROM users u WHERE u.role = 'teacher'").all();
  const announcements = db.prepare("SELECT an.*, u.name as author_name, u.avatar as author_avatar FROM announcements an LEFT JOIN users u ON u.id = an.author_id ORDER BY an.created_at DESC LIMIT 3").all();

  res.json({ studentCount, teacherCount, courseCount, enrollmentCount, revenue, activities, teachers, announcements });
});

router.get('/teacher', authenticate, (req, res) => {
  const db = getDB();
  const userId = req.user.id;
  const courses = db.prepare('SELECT * FROM courses WHERE teacher_id = ?').all(userId);
  const courseIds = courses.map(c => c.id);

  let totalStudents = 0, assignmentCount = 0, pendingGrading = 0;
  if (courseIds.length > 0) {
    const ph = courseIds.map(() => '?').join(',');
    totalStudents = db.prepare(`SELECT COUNT(DISTINCT student_id) as c FROM enrollments WHERE course_id IN (${ph})`).get(...courseIds).c;
    assignmentCount = db.prepare(`SELECT COUNT(*) as c FROM assignments WHERE course_id IN (${ph})`).get(...courseIds).c;
    pendingGrading = db.prepare(`SELECT COUNT(*) as c FROM submissions s JOIN assignments a ON a.id = s.assignment_id WHERE a.course_id IN (${ph}) AND s.graded = 0`).get(...courseIds).c;
  }

  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const today = days[new Date().getDay()];
  const todaySlots = db.prepare("SELECT ts.*, c.name as course_name, c.code as course_code FROM timetable_slots ts JOIN courses c ON c.id = ts.course_id WHERE ts.day = ? AND c.teacher_id = ? ORDER BY ts.time_slot").all(today, userId);

  let upcoming = [];
  if (courseIds.length > 0) {
    const ph = courseIds.map(() => '?').join(',');
    upcoming = db.prepare(`SELECT a.*, c.name as course_name, (SELECT COUNT(*) FROM submissions s WHERE s.assignment_id = a.id) as sub_count, (SELECT COUNT(*) FROM submissions s WHERE s.assignment_id = a.id AND s.graded = 0) as ungraded_count FROM assignments a JOIN courses c ON c.id = a.course_id WHERE a.course_id IN (${ph}) AND a.due_date >= date('now') ORDER BY a.due_date LIMIT 5`).all(...courseIds);
  }

  res.json({ courses, totalStudents, assignmentCount, pendingGrading, todaySlots, today, upcoming });
});

router.get('/student', authenticate, (req, res) => {
  const db = getDB();
  const userId = req.user.id;
  const courses = db.prepare("SELECT c.*, u.name as teacher_name FROM courses c JOIN enrollments e ON e.course_id = c.id LEFT JOIN users u ON u.id = c.teacher_id WHERE e.student_id = ?").all(userId);
  const courseIds = courses.map(c => c.id);

  let pending = [];
  if (courseIds.length > 0) {
    const ph = courseIds.map(() => '?').join(',');
    pending = db.prepare(`SELECT a.*, c.name as course_name FROM assignments a JOIN courses c ON c.id = a.course_id WHERE a.course_id IN (${ph}) AND a.due_date >= date('now') AND a.id NOT IN (SELECT s.assignment_id FROM submissions s WHERE s.student_id = ?) ORDER BY a.due_date`).all(...courseIds, userId);
  }

  const avgResult = db.prepare("SELECT AVG(CAST(s.score AS REAL) / a.max_score * 100) as avg FROM submissions s JOIN assignments a ON a.id = s.assignment_id WHERE s.student_id = ? AND s.graded = 1").get(userId);
  const average = avgResult && avgResult.avg !== null ? Math.round(avgResult.avg) : null;

  const attStats = db.prepare("SELECT COUNT(CASE WHEN ar.status='present' THEN 1 END) as present, COUNT(CASE WHEN ar.status='late' THEN 1 END) as late, COUNT(CASE WHEN ar.status='absent' THEN 1 END) as absent, COUNT(*) as total FROM attendance_records ar WHERE ar.student_id = ?").get(userId);
  attStats.rate = attStats.total > 0 ? Math.round(((attStats.present + attStats.late) / attStats.total) * 100) : 100;

  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const today = days[new Date().getDay()];
  let todaySlots = [];
  if (courseIds.length > 0) {
    const ph = courseIds.map(() => '?').join(',');
    todaySlots = db.prepare(`SELECT ts.*, c.name as course_name, c.code as course_code, u.name as teacher_name FROM timetable_slots ts JOIN courses c ON c.id = ts.course_id LEFT JOIN users u ON u.id = c.teacher_id WHERE ts.day = ? AND ts.course_id IN (${ph}) ORDER BY ts.time_slot`).all(today, ...courseIds);
  }

  let announcements = [];
  if (courseIds.length > 0) {
    const ph = courseIds.map(() => '?').join(',');
    announcements = db.prepare(`SELECT an.*, u.name as author_name, u.avatar as author_avatar FROM announcements an LEFT JOIN users u ON u.id = an.author_id WHERE an.type = 'general' OR an.course_id IN (${ph}) ORDER BY an.created_at DESC LIMIT 3`).all(...courseIds);
  }

  res.json({ courses, pending, average, attStats, todaySlots, today, announcements });
});

module.exports = router;
