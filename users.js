// ===== Users Routes =====
const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const { getDB } = require('../db/database');
const { authenticate, requireRole } = require('../middleware/auth');

function genId() { return 'u_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5); }

router.get('/', authenticate, (req, res) => {
    const db = getDB();
    const { role } = req.query;
    const users = role
        ? db.prepare('SELECT id,username,name,email,phone,role,avatar,subject,grade,parent_phone,created_at FROM users WHERE role = ?').all(role)
        : db.prepare('SELECT id,username,name,email,phone,role,avatar,subject,grade,parent_phone,created_at FROM users').all();
    res.json(users);
});

router.get('/:id', authenticate, (req, res) => {
    const db = getDB();
    const user = db.prepare('SELECT id,username,name,email,phone,role,avatar,subject,grade,parent_phone FROM users WHERE id = ?').get(req.params.id);
    if (!user) return res.status(404).json({ error: 'Not found' });
    res.json(user);
});

router.post('/', authenticate, requireRole('admin'), (req, res) => {
    const db = getDB();
    const { username, password, name, email, phone, role, subject, grade, parentPhone } = req.body;
    if (!username || !password || !name || !role) return res.status(400).json({ error: 'Missing fields' });

    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existing) return res.status(409).json({ error: 'Username exists' });

    const id = genId();
    const hashed = bcrypt.hashSync(password, 10);
    const avatar = ['cyan', 'lime', 'orange', 'magenta', 'violet'][Math.floor(Math.random() * 5)];
    db.prepare('INSERT INTO users (id,username,password,name,email,phone,role,avatar,subject,grade,parent_phone) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
        .run(id, username, hashed, name, email || null, phone || null, role, avatar, subject || null, grade || null, parentPhone || null);

    const user = db.prepare('SELECT id,username,name,email,phone,role,avatar,subject,grade,parent_phone FROM users WHERE id = ?').get(id);
    res.status(201).json(user);
});

router.put('/:id', authenticate, (req, res) => {
    const db = getDB();
    if (req.user.role !== 'admin' && req.user.id !== req.params.id) return res.status(403).json({ error: 'Forbidden' });

    const { name, email, phone, subject, grade, parentPhone, password, username } = req.body;
    const updates = [], values = [];
    if (name) { updates.push('name = ?'); values.push(name); }
    if (email) { updates.push('email = ?'); values.push(email); }
    if (phone) { updates.push('phone = ?'); values.push(phone); }
    if (subject) { updates.push('subject = ?'); values.push(subject); }
    if (grade) { updates.push('grade = ?'); values.push(grade); }
    if (parentPhone) { updates.push('parent_phone = ?'); values.push(parentPhone); }
    if (username) { updates.push('username = ?'); values.push(username); }
    if (password) { updates.push('password = ?'); values.push(bcrypt.hashSync(password, 10)); }
    if (!updates.length) return res.status(400).json({ error: 'No fields' });

    values.push(req.params.id);
    db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    res.json(db.prepare('SELECT id,username,name,email,phone,role,avatar,subject,grade,parent_phone FROM users WHERE id = ?').get(req.params.id));
});

router.delete('/:id', authenticate, requireRole('admin'), (req, res) => {
    const db = getDB();
    const result = db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'Not found' });
    res.json({ success: true });
});

module.exports = router;
