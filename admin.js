// ===== Admin Dashboard — API-backed =====
const AdminDashboard = {
  async render(section = 'overview') {
    const content = document.getElementById('content-area');
    const sections = {
      overview: this.renderOverview,
      teachers: this.renderTeachers,
      students: this.renderStudents,
      courses: this.renderCourses,
      timetable: this.renderTimetable,
      attendance: this.renderAttendance,
      announcements: this.renderAnnouncements
    };
    await (sections[section] || sections.overview).call(this);
    setTimeout(() => this.animateCounters(), 50);
  },

  animateCounters() {
    document.querySelectorAll('[data-count]').forEach(el => {
      const target = parseInt(el.dataset.count);
      let cur = 0; const step = Math.max(1, Math.floor(target / 25));
      const iv = setInterval(() => { cur += step; if (cur >= target) { cur = target; clearInterval(iv); } el.textContent = cur; }, 30);
    });
  },

  async renderOverview() {
    const data = await API.get('/dashboard/admin');
    document.getElementById('content-area').innerHTML = `
      <div class="stats-grid">
        <div class="stat-card cyan animate-fade-in delay-1"><div class="stat-icon">👨‍🎓</div><div class="stat-value" data-count="${data.studentCount}">0</div><div class="stat-label">Total Students</div><div class="stat-change up">↑ 12% this month</div></div>
        <div class="stat-card lime animate-fade-in delay-2"><div class="stat-icon">👩‍🏫</div><div class="stat-value" data-count="${data.teacherCount}">0</div><div class="stat-label">Total Teachers</div><div class="stat-change up">↑ Active</div></div>
        <div class="stat-card violet animate-fade-in delay-3"><div class="stat-icon">📚</div><div class="stat-value" data-count="${data.courseCount}">0</div><div class="stat-label">Active Courses</div><div class="stat-change up">↑ 2 new</div></div>
        <div class="stat-card gold animate-fade-in delay-4"><div class="stat-icon">💰</div><div class="stat-value">${formatCurrency(data.revenue)}</div><div class="stat-label">Monthly Revenue</div><div class="stat-change up">↑ 8% growth</div></div>
      </div>
      <div class="card animate-fade-in delay-3" style="margin-bottom:var(--space-6);">
        <h3 class="card-title" style="margin-bottom:var(--space-4);">⚡ Quick Actions</h3>
        <div class="quick-actions">
          <button class="quick-action-btn" onclick="AdminDashboard.addStudent()"><span class="icon">👤</span>Add Student</button>
          <button class="quick-action-btn" onclick="AdminDashboard.addTeacher()"><span class="icon">👩‍🏫</span>Add Teacher</button>
          <button class="quick-action-btn" onclick="AdminDashboard.addCourse()"><span class="icon">📚</span>New Course</button>
          <button class="quick-action-btn" onclick="AdminDashboard.addAnnouncement()"><span class="icon">📢</span>Announce</button>
          <button class="quick-action-btn" onclick="App.navigate('attendance')"><span class="icon">📋</span>Attendance</button>
          <button class="quick-action-btn" onclick="App.navigate('timetable')"><span class="icon">📅</span>Timetable</button>
        </div>
      </div>
      <div class="content-grid">
        <div class="card animate-fade-in delay-4">
          <div class="card-header"><h3 class="card-title">📊 Weekly Activity</h3><span class="badge badge-info">This Week</span></div>
          <div style="display:flex;gap:var(--space-6);margin-bottom:var(--space-4);">
            <div style="text-align:center"><div style="font-size:var(--font-size-2xl);font-weight:700;color:var(--color-accent-cyan);">${data.enrollmentCount}</div><div style="font-size:var(--font-size-xs);color:var(--color-text-muted)">Enrolments</div></div>
            <div style="text-align:center"><div style="font-size:var(--font-size-2xl);font-weight:700;color:var(--color-accent-lime);">8</div><div style="font-size:var(--font-size-xs);color:var(--color-text-muted)">Submissions</div></div>
            <div style="text-align:center"><div style="font-size:var(--font-size-2xl);font-weight:700;color:var(--color-accent-violet);">8</div><div style="font-size:var(--font-size-xs);color:var(--color-text-muted)">Sessions</div></div>
          </div>
          <div class="mini-chart" style="display:flex;align-items:flex-end;gap:6px;height:80px;">
            ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => { const h = 20 + Math.random() * 60; return `<div style="flex:1;text-align:center;"><div style="height:${h}px;background:var(--gradient-primary);border-radius:4px 4px 0 0;"></div><span style="font-size:0.55rem;color:var(--color-text-muted)">${d}</span></div>`; }).join('')}
          </div>
        </div>
        <div class="card animate-fade-in delay-5">
          <div class="card-header"><h3 class="card-title">🕐 Recent Activity</h3></div>
          <div class="activity-timeline">
            ${data.activities.map(a => `<div class="activity-item"><div class="activity-dot"></div><div class="activity-content"><strong>${a.icon} ${a.message}</strong><span style="font-size:var(--font-size-xs);color:var(--color-text-muted);display:block;">${getRelativeTime(a.created_at)}</span></div></div>`).join('')}
          </div>
        </div>
        <div class="card animate-fade-in delay-6">
          <div class="card-header"><h3 class="card-title">👩‍🏫 Teachers</h3><button class="btn btn-sm btn-secondary" onclick="App.navigate('teachers')">View All →</button></div>
          ${data.teachers.map(t => `<div style="display:flex;align-items:center;justify-content:space-between;padding:var(--space-3) 0;border-bottom:1px solid var(--color-border);">
            <div style="display:flex;align-items:center;gap:var(--space-3);"><div class="avatar avatar-sm avatar-${t.avatar}">${getUserInitials(t.name)}</div><div><strong style="font-size:var(--font-size-sm);">${t.name}</strong><span style="font-size:var(--font-size-xs);color:var(--color-text-muted);display:block;">${t.subject || '-'} • ${t.course_count} courses</span></div></div>
            <span class="badge badge-success">Active</span></div>`).join('')}
        </div>
      </div>`;
  },

  async renderTeachers() {
    const teachers = await API.get('/users?role=teacher');
    document.getElementById('content-area').innerHTML = `
      <div class="page-header"><h3>👩‍🏫 Manage Teachers</h3><button class="btn btn-primary" onclick="AdminDashboard.addTeacher()">+ Add Teacher</button></div>
      <div class="card animate-fade-in"><div class="table-wrapper"><table class="table">
        <thead><tr><th>Name</th><th>Subject</th><th>Email</th><th>Phone</th><th>Actions</th></tr></thead>
        <tbody>${teachers.map(t => `<tr>
          <td style="display:flex;align-items:center;gap:var(--space-3);"><div class="avatar avatar-sm avatar-${t.avatar}">${getUserInitials(t.name)}</div>${t.name}</td>
          <td>${t.subject || '-'}</td><td>${t.email || '-'}</td><td>${t.phone || '-'}</td>
          <td><button class="btn btn-sm btn-secondary" onclick="AdminDashboard.editUser('${t.id}')">✏️</button> <button class="btn btn-sm btn-ghost text-danger" onclick="AdminDashboard.deleteUser('${t.id}','teacher')">🗑️</button></td>
        </tr>`).join('')}</tbody>
      </table></div></div>`;
  },

  async renderStudents() {
    const students = await API.get('/users?role=student');
    const rows = [];
    for (const s of students) {
      const courses = await Courses.getByStudent(s.id);
      const avg = await Assignments.getStudentAverage(s.id);
      const att = await Attendance.getStudentStats(s.id);
      rows.push(`<tr>
        <td style="display:flex;align-items:center;gap:var(--space-3);"><div class="avatar avatar-sm avatar-${s.avatar}">${getUserInitials(s.name)}</div>${s.name}</td>
        <td><span class="badge badge-info">Grade ${s.grade || '-'}</span></td>
        <td>${s.email || '-'}</td><td>${courses.length}</td>
        <td>${avg !== null ? `<span class="badge badge-${avg >= 70 ? 'success' : avg >= 50 ? 'warning' : 'danger'}">${avg}%</span>` : '-'}</td>
        <td><div class="progress-bar" style="width:100px"><div class="progress-fill" style="width:${att.rate}%"></div></div> ${att.rate}%</td>
        <td><button class="btn btn-sm btn-secondary" onclick="AdminDashboard.editUser('${s.id}')">✏️</button> <button class="btn btn-sm btn-ghost text-danger" onclick="AdminDashboard.deleteUser('${s.id}','student')">🗑️</button></td>
      </tr>`);
    }
    document.getElementById('content-area').innerHTML = `
      <div class="page-header"><h3>👨‍🎓 Manage Students</h3><button class="btn btn-primary" onclick="AdminDashboard.addStudent()">+ Add Student</button></div>
      <div class="card animate-fade-in"><div class="table-wrapper"><table class="table">
        <thead><tr><th>Name</th><th>Grade</th><th>Email</th><th>Courses</th><th>Avg Grade</th><th>Attendance</th><th>Actions</th></tr></thead>
        <tbody>${rows.join('')}</tbody>
      </table></div></div>`;
  },

  async renderCourses() {
    const courses = await Courses.getAll();
    const teachers = await API.get('/users?role=teacher');
    const rows = [];
    for (const c of courses) {
      const count = await Courses.getEnrollmentCount(c.id);
      const teacher = teachers.find(t => t.id === c.teacher_id);
      rows.push(`<tr>
        <td><strong>${c.name}</strong> <span class="badge badge-info">${c.code}</span></td>
        <td>${teacher ? teacher.name : '-'}</td><td>Grade ${c.grade || '-'}</td><td>${count}</td>
        <td><span class="badge badge-success">${c.status}</span></td><td>${formatCurrency(c.fee || 0)}</td>
        <td><button class="btn btn-sm btn-secondary" onclick="AdminDashboard.editCourse('${c.id}')">✏️</button> <button class="btn btn-sm btn-ghost text-danger" onclick="AdminDashboard.deleteCourse('${c.id}')">🗑️</button></td>
      </tr>`);
    }
    document.getElementById('content-area').innerHTML = `
      <div class="page-header"><h3>📚 Manage Courses</h3><button class="btn btn-primary" onclick="AdminDashboard.addCourse()">+ New Course</button></div>
      <div class="card animate-fade-in"><div class="table-wrapper"><table class="table">
        <thead><tr><th>Course</th><th>Teacher</th><th>Grade</th><th>Students</th><th>Status</th><th>Fee</th><th>Actions</th></tr></thead>
        <tbody>${rows.join('')}</tbody>
      </table></div></div>`;
  },

  async renderTimetable() {
    const timetable = await API.get('/timetable');
    const today = getDayOfWeek();
    document.getElementById('content-area').innerHTML = `
      <div class="page-header"><h3>📅 Timetable</h3></div>
      <div class="card animate-fade-in"><div class="table-wrapper"><table class="table">
        <thead><tr><th>Day</th><th>Time</th><th>Course</th><th>Teacher</th><th>Room</th></tr></thead>
        <tbody>${timetable.map(day => day.slots.map((s, i) => `<tr style="${day.day === today ? 'background:rgba(0,212,255,0.04)' : ''}">
          ${i === 0 ? `<td rowspan="${day.slots.length}" style="font-weight:600;${day.day === today ? 'color:var(--color-accent-cyan)' : ''}">${day.day} ${day.day === today ? '<span class="badge badge-info">Today</span>' : ''}</td>` : ''}
          <td style="color:var(--color-text-muted)">${s.time_slot}</td>
          <td><span class="badge badge-info">${s.course_code || '-'}</span> ${s.course_name || '-'}</td>
          <td>${s.teacher_name || '-'}</td><td style="color:var(--color-text-muted)">${s.room || '-'}</td>
        </tr>`).join('')).join('')}</tbody>
      </table></div></div>`;
  },

  async renderAttendance() {
    const courses = await Courses.getAll();
    const cards = [];
    for (const c of courses) {
      const stats = await Attendance.getCourseStats(c.id);
      const rate = stats.total > 0 ? Math.round(((stats.present + stats.late) / stats.total) * 100) : 0;
      cards.push(`<div class="card animate-fade-in">
        <h4>${c.name} <span class="badge badge-info">${c.code}</span></h4>
        <div style="display:flex;gap:var(--space-6);margin:var(--space-4) 0;">
          <div style="text-align:center"><div style="font-size:var(--font-size-xl);font-weight:700;color:var(--color-accent-lime)">${stats.present}</div><div style="font-size:var(--font-size-xs);color:var(--color-text-muted)">Present</div></div>
          <div style="text-align:center"><div style="font-size:var(--font-size-xl);font-weight:700;color:var(--color-accent-gold)">${stats.late}</div><div style="font-size:var(--font-size-xs);color:var(--color-text-muted)">Late</div></div>
          <div style="text-align:center"><div style="font-size:var(--font-size-xl);font-weight:700;color:var(--color-accent-magenta)">${stats.absent}</div><div style="font-size:var(--font-size-xs);color:var(--color-text-muted)">Absent</div></div>
        </div>
        <div class="progress-bar"><div class="progress-fill" style="width:${rate}%"></div></div>
        <span style="font-size:var(--font-size-xs);color:var(--color-text-muted);">${rate}% • ${stats.sessions} sessions</span>
      </div>`);
    }
    document.getElementById('content-area').innerHTML = `<div class="page-header"><h3>📋 Attendance Overview</h3></div><div class="content-grid">${cards.join('')}</div>`;
  },

  async renderAnnouncements() {
    const announcements = await Announcements.getAll();
    document.getElementById('content-area').innerHTML = `
      <div class="page-header"><h3>📢 Announcements</h3><button class="btn btn-primary" onclick="AdminDashboard.addAnnouncement()">+ Post Announcement</button></div>
      ${announcements.map(a => Announcements.renderCard(a)).join('')}
      ${announcements.length === 0 ? '<div class="empty-state"><div class="empty-state-icon">📢</div><p class="empty-state-text">No announcements</p></div>' : ''}`;
  },

  // ===== CRUD Actions =====
  addStudent() {
    openModal('Add Student', `<form onsubmit="AdminDashboard.saveUser(event,'student')">
      <div class="form-group"><label class="form-label">Full Name</label><input class="form-input" name="name" required></div>
      <div class="form-group"><label class="form-label">Username</label><input class="form-input" name="username" required></div>
      <div class="form-group"><label class="form-label">Password</label><input class="form-input" name="password" type="password" value="student123" required></div>
      <div class="form-group"><label class="form-label">Email</label><input class="form-input" name="email" type="email"></div>
      <div class="form-group"><label class="form-label">Grade</label><select class="form-input" name="grade"><option value="10">Grade 10</option><option value="11">Grade 11</option></select></div>
      <div class="form-group"><label class="form-label">Phone</label><input class="form-input" name="phone"></div>
      <div class="form-group"><label class="form-label">Parent Phone</label><input class="form-input" name="parentPhone"></div>
      <div style="display:flex;gap:var(--space-3);justify-content:flex-end;"><button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary">Add Student</button></div></form>`);
  },
  addTeacher() {
    openModal('Add Teacher', `<form onsubmit="AdminDashboard.saveUser(event,'teacher')">
      <div class="form-group"><label class="form-label">Full Name</label><input class="form-input" name="name" required></div>
      <div class="form-group"><label class="form-label">Username</label><input class="form-input" name="username" required></div>
      <div class="form-group"><label class="form-label">Password</label><input class="form-input" name="password" type="password" value="teacher123" required></div>
      <div class="form-group"><label class="form-label">Email</label><input class="form-input" name="email" type="email"></div>
      <div class="form-group"><label class="form-label">Subject</label><input class="form-input" name="subject"></div>
      <div class="form-group"><label class="form-label">Phone</label><input class="form-input" name="phone"></div>
      <div style="display:flex;gap:var(--space-3);justify-content:flex-end;"><button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary">Add Teacher</button></div></form>`);
  },
  async saveUser(e, role) {
    e.preventDefault(); const f = e.target;
    try {
      await API.post('/users', { username: f.username.value, password: f.password.value, name: f.name.value, email: f.email?.value, phone: f.phone?.value, role, subject: f.subject?.value, grade: f.grade?.value, parentPhone: f.parentPhone?.value });
      closeModal(); showToast(`${role} added!`, 'success'); App.navigate(role === 'teacher' ? 'teachers' : 'students');
    } catch (err) { showToast(err.message, 'error'); }
  },
  async editUser(id) {
    const user = await API.get(`/users/${id}`);
    if (!user) return;
    openModal('Edit User', `<form onsubmit="AdminDashboard.updateUser(event,'${id}')">
      <div class="form-group"><label class="form-label">Name</label><input class="form-input" name="name" value="${user.name}" required></div>
      <div class="form-group"><label class="form-label">Email</label><input class="form-input" name="email" value="${user.email || ''}"></div>
      <div class="form-group"><label class="form-label">Phone</label><input class="form-input" name="phone" value="${user.phone || ''}"></div>
      ${user.role === 'teacher' ? `<div class="form-group"><label class="form-label">Subject</label><input class="form-input" name="subject" value="${user.subject || ''}"></div>` : ''}
      ${user.role === 'student' ? `<div class="form-group"><label class="form-label">Grade</label><select class="form-input" name="grade"><option value="10" ${user.grade === '10' ? 'selected' : ''}>10</option><option value="11" ${user.grade === '11' ? 'selected' : ''}>11</option></select></div>` : ''}
      <div style="display:flex;gap:var(--space-3);justify-content:flex-end;"><button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary">Save</button></div></form>`);
  },
  async updateUser(e, id) {
    e.preventDefault(); const f = e.target;
    try {
      await API.put(`/users/${id}`, { name: f.name.value, email: f.email.value, phone: f.phone.value, subject: f.subject?.value, grade: f.grade?.value });
      closeModal(); showToast('Updated!', 'success'); App.navigate(App.currentSection);
    } catch (err) { showToast(err.message, 'error'); }
  },
  deleteUser(id, role) {
    openModal('Confirm Delete', `<p style="margin-bottom:var(--space-6);">Delete this ${role}?</p>
      <div style="display:flex;gap:var(--space-3);justify-content:flex-end;">
        <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
        <button class="btn btn-danger" onclick="AdminDashboard.confirmDeleteUser('${id}','${role}')">Delete</button></div>`);
  },
  async confirmDeleteUser(id, role) {
    await API.delete(`/users/${id}`); closeModal(); showToast('Deleted', 'success'); App.navigate(role === 'teacher' ? 'teachers' : 'students');
  },
  async addCourse() {
    const teachers = await API.get('/users?role=teacher');
    openModal('New Course', `<form onsubmit="AdminDashboard.saveCourse(event)">
      <div class="form-group"><label class="form-label">Name</label><input class="form-input" name="name" required></div>
      <div class="form-group"><label class="form-label">Code</label><input class="form-input" name="code" required placeholder="e.g. MATH-10"></div>
      <div class="form-group"><label class="form-label">Description</label><textarea class="form-input" name="description"></textarea></div>
      <div class="form-group"><label class="form-label">Teacher</label><select class="form-input" name="teacher_id"><option value="">Select...</option>${teachers.map(t => `<option value="${t.id}">${t.name}</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">Grade</label><select class="form-input" name="grade"><option value="10">10</option><option value="11">11</option></select></div>
      <div class="form-group"><label class="form-label">Schedule</label><input class="form-input" name="schedule"></div>
      <div class="form-group"><label class="form-label">Fee (Rs.)</label><input class="form-input" name="fee" type="number" value="3000"></div>
      <div style="display:flex;gap:var(--space-3);justify-content:flex-end;"><button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary">Create</button></div></form>`);
  },
  async saveCourse(e) {
    e.preventDefault(); const f = e.target;
    try {
      await Courses.create({ name: f.name.value, code: f.code.value, description: f.description.value, teacher_id: f.teacher_id.value, grade: f.grade.value, schedule: f.schedule.value, fee: parseInt(f.fee.value) || 0 });
      closeModal(); showToast('Course created!', 'success'); App.navigate('courses');
    } catch (err) { showToast(err.message, 'error'); }
  },
  async editCourse(id) {
    const c = await Courses.getById(id);
    const teachers = await API.get('/users?role=teacher');
    openModal('Edit Course', `<form onsubmit="AdminDashboard.updateCourse(event,'${id}')">
      <div class="form-group"><label class="form-label">Name</label><input class="form-input" name="name" value="${c.name}" required></div>
      <div class="form-group"><label class="form-label">Code</label><input class="form-input" name="code" value="${c.code}" required></div>
      <div class="form-group"><label class="form-label">Description</label><textarea class="form-input" name="description">${c.description || ''}</textarea></div>
      <div class="form-group"><label class="form-label">Teacher</label><select class="form-input" name="teacher_id">${teachers.map(t => `<option value="${t.id}" ${t.id === c.teacher_id ? 'selected' : ''}>${t.name}</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">Fee</label><input class="form-input" name="fee" type="number" value="${c.fee || 0}"></div>
      <div style="display:flex;gap:var(--space-3);justify-content:flex-end;"><button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary">Update</button></div></form>`);
  },
  async updateCourse(e, id) {
    e.preventDefault(); const f = e.target;
    try {
      await Courses.update(id, { name: f.name.value, code: f.code.value, description: f.description.value, teacher_id: f.teacher_id.value, fee: parseInt(f.fee.value) || 0 });
      closeModal(); showToast('Updated!', 'success'); App.navigate('courses');
    } catch (err) { showToast(err.message, 'error'); }
  },
  deleteCourse(id) {
    openModal('Delete Course', `<p style="margin-bottom:var(--space-6);">Delete this course?</p>
      <div style="display:flex;gap:var(--space-3);justify-content:flex-end;"><button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
      <button class="btn btn-danger" onclick="AdminDashboard.confirmDeleteCourse('${id}')">Delete</button></div>`);
  },
  async confirmDeleteCourse(id) { await Courses.delete(id); closeModal(); showToast('Deleted', 'success'); App.navigate('courses'); },
  addAnnouncement() {
    openModal('Post Announcement', `<form onsubmit="AdminDashboard.saveAnnouncement(event)">
      <div class="form-group"><label class="form-label">Title</label><input class="form-input" name="title" required></div>
      <div class="form-group"><label class="form-label">Content</label><textarea class="form-input" name="content" required></textarea></div>
      <div class="form-group"><label class="form-label">Priority</label><select class="form-input" name="priority"><option value="normal">Normal</option><option value="high">High / Important</option></select></div>
      <div style="display:flex;gap:var(--space-3);justify-content:flex-end;"><button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary">Post</button></div></form>`);
  },
  async saveAnnouncement(e) {
    e.preventDefault(); const f = e.target;
    try {
      await Announcements.create({ title: f.title.value, content: f.content.value, type: 'general', priority: f.priority.value });
      closeModal(); showToast('Posted!', 'success'); App.navigate('announcements');
    } catch (err) { showToast(err.message, 'error'); }
  }
};
