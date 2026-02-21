// ===== Timetable Routes =====
const express = require('express');
const router = express.Router();
const { getDB } = require('../db/database');
const { authenticate } = require('../middleware/auth');

router.get('/', authenticate, (req, res) => {
    const db = getDB();
    const { teacher_id, student_id } = req.query;
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    const timetable = days.map(day => {
        let sql = "SELECT ts.*, c.name as course_name, c.code as course_code, u.name as teacher_name FROM timetable_slots ts LEFT JOIN courses c ON c.id = ts.course_id LEFT JOIN users u ON u.id = c.teacher_id WHERE ts.day = ?";
        const params = [day];

        if (teacher_id) {
            sql += ' AND c.teacher_id = ?';
            params.push(teacher_id);
        }
        if (student_id) {
            sql += ' AND ts.course_id IN (SELECT e.course_id FROM enrollments e WHERE e.student_id = ?)';
            params.push(student_id);
        }
        sql += ' ORDER BY ts.time_slot';
        return { day, slots: db.prepare(sql).all(...params) };
    });

    res.json(timetable.filter(d => d.slots.length > 0));
});

module.exports = router;
