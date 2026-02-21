// ===== SQLite Database Layer (sql.js — pure JS) =====
const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, 'eduflow.db');
let db = null;

// Save DB to disk periodically
function saveDB() {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

// Auto-save every 5 seconds
setInterval(saveDB, 5000);

// ===== Initialize =====
async function initDatabase() {
  const SQL = await initSqlJs();

  // Load existing DB or create new
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
    console.log('📂 Loaded existing database');
  } else {
    db = new SQL.Database();
    console.log('🆕 Created new database');
  }

  db.run('PRAGMA foreign_keys = ON');

  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      role TEXT NOT NULL CHECK(role IN ('admin','teacher','student')),
      avatar TEXT DEFAULT 'cyan',
      subject TEXT,
      grade TEXT,
      parent_phone TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      code TEXT UNIQUE NOT NULL,
      description TEXT,
      teacher_id TEXT,
      grade TEXT,
      schedule TEXT,
      status TEXT DEFAULT 'active',
      color TEXT DEFAULT 'cyan',
      fee INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      enrolled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(student_id, course_id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS assignments (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      type TEXT DEFAULT 'homework',
      due_date TEXT NOT NULL,
      max_score INTEGER DEFAULT 100,
      status TEXT DEFAULT 'active',
      created_at TEXT DEFAULT (date('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY,
      assignment_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      content TEXT,
      submitted_at TEXT DEFAULT (date('now')),
      score INTEGER,
      graded INTEGER DEFAULT 0,
      feedback TEXT DEFAULT '',
      UNIQUE(assignment_id, student_id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS attendance (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      date TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(course_id, date)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS attendance_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      attendance_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('present','late','absent')),
      UNIQUE(attendance_id, student_id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      author_id TEXT,
      author_role TEXT,
      course_id TEXT,
      type TEXT DEFAULT 'general',
      priority TEXT DEFAULT 'normal',
      created_at TEXT DEFAULT (date('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS timetable_slots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      day TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      course_id TEXT,
      room TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS activities (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      message TEXT NOT NULL,
      user_id TEXT,
      icon TEXT DEFAULT '📌',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Seed if empty
  const userCount = db.exec("SELECT COUNT(*) FROM users")[0]?.values[0][0] || 0;
  if (userCount === 0) {
    seedDatabase();
  }

  saveDB();
  return db;
}

function seedDatabase() {
  const h = (pwd) => bcrypt.hashSync(pwd, 10);

  // Users
  const users = [
    ['u1', 'admin', h('admin123'), 'Mr. Kamal Perera', 'admin@eduflow.lk', '+94 77 123 4567', 'admin', 'cyan', null, null, null],
    ['u2', 'teacher1', h('teacher123'), 'Mrs. Nimali Fernando', 'nimali@eduflow.lk', '+94 77 234 5678', 'teacher', 'lime', 'Mathematics', null, null],
    ['u3', 'teacher2', h('teacher123'), 'Mr. Ruwan Silva', 'ruwan@eduflow.lk', '+94 77 345 6789', 'teacher', 'violet', 'Science', null, null],
    ['u4', 'teacher3', h('teacher123'), 'Ms. Dilani Jayawardena', 'dilani@eduflow.lk', '+94 77 456 7890', 'teacher', 'orange', 'English', null, null],
    ['u5', 'student1', h('student123'), 'Kasun Bandara', 'kasun@eduflow.lk', '+94 77 111 2222', 'student', 'cyan', null, '10', '+94 77 111 2222'],
    ['u6', 'student2', h('student123'), 'Sachini Dias', 'sachini@eduflow.lk', '+94 77 222 3333', 'student', 'lime', null, '10', '+94 77 222 3333'],
    ['u7', 'student3', h('student123'), 'Tharindu Kumara', 'tharindu@eduflow.lk', '+94 77 333 4444', 'student', 'orange', null, '11', '+94 77 333 4444'],
    ['u8', 'student4', h('student123'), 'Nethmi Perera', 'nethmi@eduflow.lk', '+94 77 444 5555', 'student', 'magenta', null, '11', '+94 77 444 5555'],
    ['u9', 'student5', h('student123'), 'Dinesh Rajapaksha', 'dinesh@eduflow.lk', '+94 77 555 6666', 'student', 'violet', null, '10', '+94 77 555 6666'],
    ['u10', 'student6', h('student123'), 'Rashmi Wijesinghe', 'rashmi@eduflow.lk', '+94 77 666 7777', 'student', 'cyan', null, '11', '+94 77 666 7777'],
    ['u11', 'student7', h('student123'), 'Isuru Gunawardena', 'isuru@eduflow.lk', '+94 77 777 8888', 'student', 'lime', null, '10', '+94 77 777 8888'],
    ['u12', 'student8', h('student123'), 'Malsha Kumari', 'malsha@eduflow.lk', '+94 77 888 9999', 'student', 'orange', null, '11', '+94 77 888 9999'],
    ['u13', 'student9', h('student123'), 'Chamara Dissanayake', 'chamara@eduflow.lk', '+94 77 999 0000', 'student', 'magenta', null, '10', '+94 77 999 0000'],
    ['u14', 'student10', h('student123'), 'Sanduni Hettiarachchi', 'sanduni@eduflow.lk', '+94 77 000 1111', 'student', 'violet', null, '11', '+94 77 000 1111']
  ];
  users.forEach(u => db.run(`INSERT INTO users (id,username,password,name,email,phone,role,avatar,subject,grade,parent_phone) VALUES (?,?,?,?,?,?,?,?,?,?,?)`, u));

  // Courses
  [
    ['c1', 'Mathematics', 'MATH-10', 'Advanced mathematics for Grade 10.', 'u2', '10', 'Mon, Wed, Fri - 8:00 AM', 'active', 'cyan', 3500],
    ['c2', 'Science', 'SCI-10', 'General science fundamentals.', 'u3', '10', 'Tue, Thu - 9:00 AM', 'active', 'lime', 3000],
    ['c3', 'English Literature', 'ENG-10', 'English language and literature.', 'u4', '10', 'Mon, Wed - 10:30 AM', 'active', 'orange', 2500],
    ['c4', 'Advanced Mathematics', 'MATH-11', 'Calculus and statistics for Grade 11.', 'u2', '11', 'Tue, Thu, Sat - 8:00 AM', 'active', 'violet', 4000],
    ['c5', 'Biology', 'BIO-11', 'Cell biology, genetics, anatomy.', 'u3', '11', 'Mon, Fri - 11:00 AM', 'active', 'magenta', 3500]
  ].forEach(c => db.run(`INSERT INTO courses (id,name,code,description,teacher_id,grade,schedule,status,color,fee) VALUES (?,?,?,?,?,?,?,?,?,?)`, c));

  // Enrollments
  [['u5', 'c1'], ['u5', 'c2'], ['u5', 'c3'], ['u6', 'c1'], ['u6', 'c2'], ['u6', 'c3'],
  ['u9', 'c1'], ['u9', 'c2'], ['u11', 'c1'], ['u11', 'c3'], ['u13', 'c2'], ['u13', 'c3'],
  ['u7', 'c4'], ['u7', 'c5'], ['u8', 'c4'], ['u8', 'c5'], ['u10', 'c4'], ['u10', 'c5'],
  ['u12', 'c4'], ['u12', 'c5'], ['u14', 'c4'], ['u14', 'c5']
  ].forEach(e => db.run(`INSERT INTO enrollments (student_id,course_id) VALUES (?,?)`, e));

  // Assignments
  [
    ['a1', 'c1', 'Quadratic Equations Problem Set', 'Solve problems 1-20.', 'homework', '2026-03-01', 100, '2026-02-15'],
    ['a2', 'c1', 'Trigonometry Quiz', 'Quiz on sin, cos, tan.', 'quiz', '2026-03-10', 50, '2026-02-18'],
    ['a3', 'c2', 'Lab Report: Chemical Reactions', 'Titration experiment report.', 'lab', '2026-03-05', 100, '2026-02-16'],
    ['a4', 'c3', 'Essay: Shakespeare Analysis', 'Macbeth Act 1 essay.', 'essay', '2026-03-08', 100, '2026-02-17'],
    ['a5', 'c4', 'Calculus Homework', 'Differentiation exercises.', 'homework', '2026-03-03', 80, '2026-02-19'],
    ['a6', 'c5', 'Cell Biology Worksheet', 'Organelle functions.', 'worksheet', '2026-03-07', 60, '2026-02-20'],
    ['a7', 'c1', 'Mid-Term Exam Practice', 'Practice paper ch 1-6.', 'exam', '2026-03-15', 100, '2026-02-21'],
    ['a8', 'c2', 'Physics Motion Problems', 'Newton\'s laws problems.', 'homework', '2026-03-12', 50, '2026-02-21']
  ].forEach(a => db.run(`INSERT INTO assignments (id,course_id,title,description,type,due_date,max_score,created_at) VALUES (?,?,?,?,?,?,?,?)`, a));

  // Submissions
  [
    ['s1', 'a1', 'u5', 'Completed all problems', '2026-02-20', 85, 1, 'Good work!'],
    ['s2', 'a1', 'u6', 'All problems solved', '2026-02-21', 92, 1, 'Excellent!'],
    ['s3', 'a3', 'u5', 'Lab report submitted', '2026-02-21', null, 0, ''],
    ['s4', 'a4', 'u6', 'Essay on Macbeth', '2026-02-20', 78, 1, 'Good analysis.'],
    ['s5', 'a5', 'u7', 'Differentiation exercises', '2026-02-21', null, 0, ''],
    ['s6', 'a5', 'u8', 'All exercises completed', '2026-02-20', 72, 1, 'Watch chain rule.'],
    ['s7', 'a1', 'u9', 'Solved problems 1-20', '2026-02-21', 68, 1, 'Improve Q10-15.'],
    ['s8', 'a6', 'u7', 'Cell organelle worksheet', '2026-02-21', 55, 1, 'Review mitochondria.']
  ].forEach(s => db.run(`INSERT INTO submissions (id,assignment_id,student_id,content,submitted_at,score,graded,feedback) VALUES (?,?,?,?,?,?,?,?)`, s));

  // Attendance
  const attData = [
    { id: 'at1', c: 'c1', d: '2026-02-17', r: [{ s: 'u5', st: 'present' }, { s: 'u6', st: 'present' }, { s: 'u9', st: 'absent' }, { s: 'u11', st: 'present' }] },
    { id: 'at2', c: 'c1', d: '2026-02-19', r: [{ s: 'u5', st: 'present' }, { s: 'u6', st: 'late' }, { s: 'u9', st: 'present' }, { s: 'u11', st: 'present' }] },
    { id: 'at3', c: 'c1', d: '2026-02-21', r: [{ s: 'u5', st: 'present' }, { s: 'u6', st: 'present' }, { s: 'u9', st: 'present' }, { s: 'u11', st: 'absent' }] },
    { id: 'at4', c: 'c2', d: '2026-02-18', r: [{ s: 'u5', st: 'present' }, { s: 'u6', st: 'present' }, { s: 'u9', st: 'present' }, { s: 'u13', st: 'absent' }] },
    { id: 'at5', c: 'c2', d: '2026-02-20', r: [{ s: 'u5', st: 'late' }, { s: 'u6', st: 'present' }, { s: 'u9', st: 'present' }, { s: 'u13', st: 'present' }] },
    { id: 'at6', c: 'c4', d: '2026-02-18', r: [{ s: 'u7', st: 'present' }, { s: 'u8', st: 'present' }, { s: 'u10', st: 'late' }, { s: 'u12', st: 'present' }, { s: 'u14', st: 'present' }] },
    { id: 'at7', c: 'c4', d: '2026-02-20', r: [{ s: 'u7', st: 'present' }, { s: 'u8', st: 'absent' }, { s: 'u10', st: 'present' }, { s: 'u12', st: 'present' }, { s: 'u14', st: 'late' }] },
    { id: 'at8', c: 'c5', d: '2026-02-20', r: [{ s: 'u7', st: 'present' }, { s: 'u8', st: 'absent' }, { s: 'u10', st: 'present' }, { s: 'u12', st: 'present' }, { s: 'u14', st: 'late' }] }
  ];
  attData.forEach(a => {
    db.run(`INSERT INTO attendance (id,course_id,date) VALUES (?,?,?)`, [a.id, a.c, a.d]);
    a.r.forEach(r => db.run(`INSERT INTO attendance_records (attendance_id,student_id,status) VALUES (?,?,?)`, [a.id, r.s, r.st]));
  });

  // Announcements
  [
    ['an1', 'Welcome to New Semester 2026', 'Welcome back! Classes resume Feb 24th.', 'u1', 'admin', null, 'general', 'high', '2026-02-15'],
    ['an2', 'Mathematics Extra Revision', 'Extra revision Sat 2-4 PM.', 'u2', 'teacher', 'c1', 'course', 'normal', '2026-02-18'],
    ['an3', 'Annual Science Fair — March 15', 'Register by March 1st!', 'u1', 'admin', null, 'general', 'high', '2026-02-20'],
    ['an4', 'Assignment Deadline Reminder', 'Submit before due date.', 'u4', 'teacher', 'c3', 'course', 'normal', '2026-02-19'],
    ['an5', 'Parent-Teacher Meeting', 'March 5th, 3-6 PM.', 'u1', 'admin', null, 'general', 'high', '2026-02-21']
  ].forEach(a => db.run(`INSERT INTO announcements (id,title,content,author_id,author_role,course_id,type,priority,created_at) VALUES (?,?,?,?,?,?,?,?,?)`, a));

  // Timetable
  [
    ['Monday', '8:00 - 9:00', 'c1', 'Room 201'], ['Monday', '9:15 - 10:15', 'c4', 'Room 301'],
    ['Monday', '10:30 - 11:30', 'c3', 'Room 102'], ['Monday', '11:00 - 12:00', 'c5', 'Lab 2'],
    ['Tuesday', '8:00 - 9:00', 'c4', 'Room 301'], ['Tuesday', '9:00 - 10:00', 'c2', 'Lab 1'], ['Tuesday', '10:30 - 11:30', 'c3', 'Room 102'],
    ['Wednesday', '8:00 - 9:00', 'c1', 'Room 201'], ['Wednesday', '10:30 - 11:30', 'c3', 'Room 102'],
    ['Thursday', '8:00 - 9:00', 'c4', 'Room 301'], ['Thursday', '9:00 - 10:00', 'c2', 'Lab 1'],
    ['Friday', '8:00 - 9:00', 'c1', 'Room 201'], ['Friday', '11:00 - 12:00', 'c5', 'Lab 2'],
    ['Saturday', '8:00 - 9:00', 'c4', 'Room 301']
  ].forEach(s => db.run(`INSERT INTO timetable_slots (day,time_slot,course_id,room) VALUES (?,?,?,?)`, s));

  // Activities
  [
    ['act1', 'grade', 'Mrs. Fernando graded Math assignment — 85/100', 'u5', '📊', '2026-02-21 14:30:00'],
    ['act2', 'announcement', 'New announcement: Annual Science Fair', 'all', '📢', '2026-02-20 10:00:00'],
    ['act3', 'submission', 'Kasun submitted Lab Report', 'u2', '📝', '2026-02-21 09:15:00'],
    ['act4', 'enrollment', 'New student enrolled in Mathematics', 'u2', '👤', '2026-02-19 11:00:00'],
    ['act5', 'attendance', 'Attendance marked for MATH-10', 'u2', '✅', '2026-02-21 08:30:00']
  ].forEach(a => db.run(`INSERT INTO activities (id,type,message,user_id,icon,created_at) VALUES (?,?,?,?,?,?)`, a));

  console.log('✅ Database seeded with sample data');
}

// ===== Wrapper for sql.js to match better-sqlite3 API =====
function getDB() {
  return {
    prepare(sql) {
      return {
        get(...params) {
          const result = db.exec(sql, params);
          if (!result.length || !result[0].values.length) return undefined;
          const cols = result[0].columns;
          const row = result[0].values[0];
          const obj = {};
          cols.forEach((c, i) => obj[c] = row[i]);
          return obj;
        },
        all(...params) {
          const result = db.exec(sql, params);
          if (!result.length) return [];
          const cols = result[0].columns;
          return result[0].values.map(row => {
            const obj = {};
            cols.forEach((c, i) => obj[c] = row[i]);
            return obj;
          });
        },
        run(...params) {
          db.run(sql, params);
          saveDB();
          return { changes: db.getRowsModified() };
        }
      };
    },
    exec(sql) { db.run(sql); },
    transaction(fn) {
      return (...args) => {
        db.run('BEGIN');
        try { fn(...args); db.run('COMMIT'); saveDB(); }
        catch (e) { db.run('ROLLBACK'); throw e; }
      };
    }
  };
}

module.exports = { initDatabase, getDB, saveDB };
