// ===== Teacher Dashboard — API-backed =====
const TeacherDashboard = {
  async render(section = 'overview') {
    const sections = { overview: this.renderOverview, 'my-courses': this.renderMyCourses, assignments: this.renderAssignments, timetable: this.renderTimetable, attendance: this.renderAttendance, announcements: this.renderAnnouncements, profile: () => ProfileSettings.render() };
    await (sections[section] || sections.overview).call(this);
    setTimeout(() => this.animateCounters(), 50);
  },

  animateCounters() {
    document.querySelectorAll('[data-count]').forEach(el => {
      const target = parseInt(el.dataset.count); let cur = 0; const step = Math.max(1, Math.floor(target / 25));
      const iv = setInterval(() => { cur += step; if (cur >= target) { cur = target; clearInterval(iv); } el.textContent = cur; }, 30);
    });
  },

  async renderOverview() {
    const data = await API.get('/dashboard/teacher');
    document.getElementById('content-area').innerHTML = `
      <div class="stats-grid">
        <div class="stat-card cyan animate-fade-in delay-1"><div class="stat-icon">📚</div><div class="stat-value" data-count="${data.courses.length}">0</div><div class="stat-label">My Courses</div></div>
        <div class="stat-card lime animate-fade-in delay-2"><div class="stat-icon">👨‍🎓</div><div class="stat-value" data-count="${data.totalStudents}">0</div><div class="stat-label">Total Students</div></div>
        <div class="stat-card orange animate-fade-in delay-3"><div class="stat-icon">📝</div><div class="stat-value" data-count="${data.assignmentCount}">0</div><div class="stat-label">Assignments</div></div>
        <div class="stat-card magenta animate-fade-in delay-4"><div class="stat-icon">⏳</div><div class="stat-value" data-count="${data.pendingGrading}">0</div><div class="stat-label">Pending Grading</div></div>
      </div>
      <div class="card animate-fade-in delay-3" style="margin-bottom:var(--space-6);">
        <h3 class="card-title" style="margin-bottom:var(--space-4);">⚡ Quick Actions</h3>
        <div class="quick-actions">
          <button class="quick-action-btn" onclick="TeacherDashboard.createAssignment()"><span class="icon">📝</span>New Assignment</button>
          <button class="quick-action-btn" onclick="App.navigate('attendance')"><span class="icon">📋</span>Mark Attendance</button>
          <button class="quick-action-btn" onclick="TeacherDashboard.addAnnouncement()"><span class="icon">📢</span>Announce</button>
          <button class="quick-action-btn" onclick="App.navigate('timetable')"><span class="icon">📅</span>Timetable</button>
        </div>
      </div>
      <div class="content-grid">
        <div class="card animate-fade-in delay-4">
          <div class="card-header"><h3 class="card-title">📅 Today's Schedule</h3><span class="badge badge-info">${data.today}</span></div>
          ${data.todaySlots.length > 0 ? data.todaySlots.map(s => `<div style="display:flex;align-items:center;gap:var(--space-3);padding:var(--space-3) 0;border-bottom:1px solid var(--color-border);">
            <div style="width:60px;font-size:var(--font-size-xs);color:var(--color-accent-cyan);font-weight:600;">${s.time_slot.split(' - ')[0]}</div>
            <div style="flex:1"><strong style="font-size:var(--font-size-sm);">${s.course_name}</strong><span style="font-size:var(--font-size-xs);color:var(--color-text-muted);display:block;">${s.room}</span></div>
            <span class="badge badge-success">Active</span></div>`).join('') : '<div class="empty-state"><p class="empty-state-text">No classes today 🎉</p></div>'}
        </div>
        <div class="card animate-fade-in delay-5">
          <div class="card-header"><h3 class="card-title">⏰ Upcoming Deadlines</h3></div>
          ${data.upcoming.length > 0 ? data.upcoming.map(a => `<div style="padding:var(--space-3) 0;border-bottom:1px solid var(--color-border);">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div><strong style="font-size:var(--font-size-sm);">${a.title}</strong><span style="font-size:var(--font-size-xs);color:var(--color-text-muted);display:block;">${a.course_name} • Due: ${formatDate(a.due_date)}</span></div>
              ${a.ungraded_count > 0 ? `<span class="badge badge-warning">${a.ungraded_count} ungraded</span>` : (a.sub_count > 0 ? '<span class="badge badge-success">All graded</span>' : '')}
            </div></div>`).join('') : '<div class="empty-state"><p class="empty-state-text">No upcoming deadlines</p></div>'}
        </div>
        <div class="card animate-fade-in delay-6">
          <div class="card-header"><h3 class="card-title">📚 My Courses</h3></div>
          ${data.courses.map(c => `<div style="display:flex;align-items:center;justify-content:space-between;padding:var(--space-3) 0;border-bottom:1px solid var(--color-border);">
            <div><strong style="font-size:var(--font-size-sm);">${c.name}</strong><span style="font-size:var(--font-size-xs);color:var(--color-text-muted);display:block;">${c.code} • Grade ${c.grade}</span></div>
            <span class="badge badge-success">${c.status}</span></div>`).join('')}
        </div>
      </div>`;
  },

  async renderMyCourses() {
    const user = Auth.getCurrentUser();
    const courses = await Courses.getByTeacher(user.id);
    const cards = [];
    for (const c of courses) {
      const students = await Courses.getEnrolledStudents(c.id);
      cards.push(`<div class="card animate-fade-in">
        <h4 style="margin-bottom:var(--space-1);">${c.name}</h4>
        <div style="margin-bottom:var(--space-3);"><span class="badge badge-info">${c.code}</span> <span class="badge badge-purple">Grade ${c.grade}</span></div>
        <p style="font-size:var(--font-size-sm);margin-bottom:var(--space-4);">${c.description || ''}</p>
        <h5 style="font-size:var(--font-size-sm);margin-bottom:var(--space-3);">Students (${students.length})</h5>
        <div style="display:flex;flex-wrap:wrap;gap:var(--space-2);">
          ${students.map(s => `<div style="display:flex;align-items:center;gap:6px;padding:4px 10px;background:rgba(255,255,255,0.03);border:1px solid var(--color-border);border-radius:var(--radius-sm);font-size:var(--font-size-xs);">
            <div class="avatar avatar-sm avatar-${s.avatar}" style="width:20px;height:20px;font-size:0.55rem;">${getUserInitials(s.name)}</div>${s.name}</div>`).join('')}
          ${students.length === 0 ? '<span style="font-size:var(--font-size-xs);color:var(--color-text-muted);">No students</span>' : ''}
        </div></div>`);
    }
    document.getElementById('content-area').innerHTML = `<div class="page-header"><h3>📚 My Courses</h3></div><div class="content-grid">${cards.join('')}</div>`;
  },

  async renderAssignments() {
    const user = Auth.getCurrentUser();
    const assignments = await Assignments.getByTeacher(user.id);
    // Get submission counts for each
    const rows = [];
    for (const a of assignments) {
      const subs = await Assignments.getSubmissions(a.id);
      const course = await Courses.getById(a.course_id);
      a.course_name = course ? course.name : '-';
      a.sub_count = subs.length;
      a.ungraded_count = subs.filter(s => !s.graded).length;
      rows.push(Assignments.renderAssignmentRow(a, 'teacher'));
    }
    document.getElementById('content-area').innerHTML = `
      <div class="page-header"><h3>📝 Assignments</h3><button class="btn btn-primary" onclick="TeacherDashboard.createAssignment()">+ Create Assignment</button></div>
      <div class="card animate-fade-in"><div class="table-wrapper"><table class="table">
        <thead><tr><th>Title</th><th>Course</th><th>Type</th><th>Due Date</th><th>Max</th><th>Submissions</th><th>Actions</th></tr></thead>
        <tbody>${rows.join('')}</tbody>
      </table></div>${assignments.length === 0 ? '<div class="empty-state"><div class="empty-state-icon">📝</div><p class="empty-state-text">No assignments yet</p></div>' : ''}</div>`;
  },

  async renderTimetable() {
    const user = Auth.getCurrentUser();
    const timetable = await API.get(`/timetable?teacher_id=${user.id}`);
    const today = getDayOfWeek();
    document.getElementById('content-area').innerHTML = `
      <div class="page-header"><h3>📅 My Timetable</h3></div>
      <div class="card animate-fade-in"><div class="table-wrapper"><table class="table">
        <thead><tr><th>Day</th><th>Time</th><th>Course</th><th>Room</th></tr></thead>
        <tbody>${timetable.map(day => day.slots.map((s, i) => `<tr style="${day.day === today ? 'background:rgba(0,212,255,0.04)' : ''}">
          ${i === 0 ? `<td rowspan="${day.slots.length}" style="font-weight:600;${day.day === today ? 'color:var(--color-accent-cyan)' : ''}">${day.day} ${day.day === today ? '<span class="badge badge-info">Today</span>' : ''}</td>` : ''}
          <td style="color:var(--color-text-muted)">${s.time_slot}</td>
          <td><span class="badge badge-info">${s.course_code || '-'}</span> ${s.course_name || '-'}</td>
          <td style="color:var(--color-text-muted)">${s.room || '-'}</td>
        </tr>`).join('')).join('')}</tbody>
      </table></div></div>`;
  },

  async renderAttendance() {
    const user = Auth.getCurrentUser();
    const courses = await Courses.getByTeacher(user.id);
    const cards = [];
    for (const c of courses) {
      const stats = await Attendance.getCourseStats(c.id);
      const rate = stats.total > 0 ? Math.round(((stats.present + stats.late) / stats.total) * 100) : 0;
      cards.push(`<div class="card animate-fade-in">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:var(--space-4);">
          <h4>${c.name} <span class="badge badge-info">${c.code}</span></h4>
          <button class="btn btn-sm btn-primary" onclick="TeacherDashboard.markAttendance('${c.id}')">Mark Attendance</button>
        </div>
        <div style="display:flex;gap:var(--space-6);margin-bottom:var(--space-4);">
          <div style="text-align:center"><div style="font-size:var(--font-size-xl);font-weight:700;color:var(--color-accent-lime)">${stats.present}</div><div style="font-size:var(--font-size-xs);color:var(--color-text-muted)">Present</div></div>
          <div style="text-align:center"><div style="font-size:var(--font-size-xl);font-weight:700;color:var(--color-accent-gold)">${stats.late}</div><div style="font-size:var(--font-size-xs);color:var(--color-text-muted)">Late</div></div>
          <div style="text-align:center"><div style="font-size:var(--font-size-xl);font-weight:700;color:var(--color-accent-magenta)">${stats.absent}</div><div style="font-size:var(--font-size-xs);color:var(--color-text-muted)">Absent</div></div>
        </div>
        <div class="progress-bar"><div class="progress-fill" style="width:${rate}%"></div></div>
        <span style="font-size:var(--font-size-xs);color:var(--color-text-muted);">${rate}% attendance • ${stats.sessions} sessions</span></div>`);
    }
    document.getElementById('content-area').innerHTML = `<div class="page-header"><h3>📋 Attendance</h3></div><div class="content-grid">${cards.join('')}</div>`;
  },

  async renderAnnouncements() {
    const user = Auth.getCurrentUser();
    const announcements = await Announcements.getForTeacher(user.id);
    document.getElementById('content-area').innerHTML = `
      <div class="page-header"><h3>📢 Announcements</h3><button class="btn btn-primary" onclick="TeacherDashboard.addAnnouncement()">+ Post</button></div>
      ${announcements.map(a => Announcements.renderCard(a)).join('')}
      ${announcements.length === 0 ? '<div class="empty-state"><div class="empty-state-icon">📢</div><p class="empty-state-text">No announcements</p></div>' : ''}`;
  },

  // Actions
  async createAssignment() {
    const user = Auth.getCurrentUser();
    const courses = await Courses.getByTeacher(user.id);
    openModal('Create Assignment', `<form onsubmit="TeacherDashboard.saveAssignment(event)">
      <div class="form-group"><label class="form-label">Course</label><select class="form-input" name="courseId" required>${courses.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">Title</label><input class="form-input" name="title" required></div>
      <div class="form-group"><label class="form-label">Type</label><select class="form-input" name="type"><option value="homework">Homework</option><option value="quiz">Quiz</option><option value="exam">Exam</option><option value="lab">Lab Report</option><option value="essay">Essay</option><option value="worksheet">Worksheet</option></select></div>
      <div class="form-group"><label class="form-label">Description</label><textarea class="form-input" name="description" required></textarea></div>
      <div class="form-group"><label class="form-label">Due Date</label><input class="form-input" name="dueDate" type="date" required></div>
      <div class="form-group"><label class="form-label">Max Score</label><input class="form-input" name="maxScore" type="number" value="100" required></div>
      <div style="display:flex;gap:var(--space-3);justify-content:flex-end;"><button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary">Create</button></div></form>`);
  },
  async saveAssignment(e) {
    e.preventDefault(); const f = e.target;
    try {
      await Assignments.create({ course_id: f.courseId.value, title: f.title.value, description: f.description.value, due_date: f.dueDate.value, max_score: parseInt(f.maxScore.value), type: f.type.value });
      closeModal(); showToast('Assignment created!', 'success'); App.navigate('assignments');
    } catch (err) { showToast(err.message, 'error'); }
  },
  async editAssignment(id) {
    const a = await Assignments.getById(id);
    const user = Auth.getCurrentUser();
    const courses = await Courses.getByTeacher(user.id);
    openModal('Edit Assignment', `<form onsubmit="TeacherDashboard.updateAssignment(event,'${id}')">
      <div class="form-group"><label class="form-label">Course</label><select class="form-input" name="courseId">${courses.map(c => `<option value="${c.id}" ${c.id === a.course_id ? 'selected' : ''}>${c.name}</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">Title</label><input class="form-input" name="title" value="${a.title}" required></div>
      <div class="form-group"><label class="form-label">Description</label><textarea class="form-input" name="description" required>${a.description || ''}</textarea></div>
      <div class="form-group"><label class="form-label">Due Date</label><input class="form-input" name="dueDate" type="date" value="${a.due_date}" required></div>
      <div class="form-group"><label class="form-label">Max Score</label><input class="form-input" name="maxScore" type="number" value="${a.max_score}" required></div>
      <div style="display:flex;gap:var(--space-3);justify-content:flex-end;"><button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary">Update</button></div></form>`);
  },
  async updateAssignment(e, id) {
    e.preventDefault(); const f = e.target;
    try {
      await Assignments.update(id, { course_id: f.courseId.value, title: f.title.value, description: f.description.value, due_date: f.dueDate.value, max_score: parseInt(f.maxScore.value) });
      closeModal(); showToast('Updated!', 'success'); App.navigate('assignments');
    } catch (err) { showToast(err.message, 'error'); }
  },
  deleteAssignment(id) {
    openModal('Delete', `<p style="margin-bottom:var(--space-6);">Delete this assignment?</p>
      <div style="display:flex;gap:var(--space-3);justify-content:flex-end;"><button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
      <button class="btn btn-danger" onclick="(async()=>{await Assignments.delete('${id}');closeModal();showToast('Deleted','success');App.navigate('assignments');})()">Delete</button></div>`);
  },
  async viewSubmissions(assignmentId) {
    const a = await Assignments.getById(assignmentId);
    const subs = await Assignments.getSubmissions(assignmentId);
    const students = await Courses.getEnrolledStudents(a.course_id);
    const course = await Courses.getById(a.course_id);
    let html = `<h4 style="margin-bottom:var(--space-1)">${a.title}</h4>
      <p style="font-size:var(--font-size-xs);color:var(--color-text-muted);margin-bottom:var(--space-4)">${course ? course.name : ''} • Max: ${a.max_score}</p>
      <div class="table-wrapper"><table class="table"><thead><tr><th>Student</th><th>Submitted</th><th>Score</th><th>Action</th></tr></thead><tbody>`;
    students.forEach(s => {
      const sub = subs.find(sb => sb.student_id === s.id);
      html += `<tr><td>${s.name}</td>
        <td>${sub ? formatDate(sub.submitted_at) : '<span class="text-muted">Not submitted</span>'}</td>
        <td>${sub && sub.graded ? `<span class="badge badge-success">${sub.score}/${a.max_score}</span>` : (sub ? '<span class="badge badge-warning">Ungraded</span>' : '-')}</td>
        <td>${sub ? `<input type="number" class="form-input" style="width:70px;display:inline;padding:4px 8px;" id="g-${sub.id}" value="${sub.score || ''}" min="0" max="${a.max_score}">
          <button class="btn btn-sm btn-success" onclick="TeacherDashboard.submitGrade('${sub.id}','g-${sub.id}')">✓</button>` : '-'}</td></tr>`;
    });
    html += '</tbody></table></div>';
    openModal('Submissions', html);
  },
  async submitGrade(sid, iid) {
    const s = parseInt(document.getElementById(iid).value);
    if (isNaN(s)) { showToast('Enter valid score', 'error'); return; }
    await Assignments.gradeSubmission(sid, s); showToast('Graded!', 'success'); closeModal(); App.navigate('assignments');
  },
  async markAttendance(courseId) {
    const course = await Courses.getById(courseId);
    const students = await Courses.getEnrolledStudents(courseId);
    const today = new Date().toISOString().split('T')[0];
    let html = `<form onsubmit="TeacherDashboard.saveAttendance(event,'${courseId}')">
      <div class="form-group"><label class="form-label">Date</label><input class="form-input" name="date" type="date" value="${today}" required></div>
      <div class="table-wrapper"><table class="table"><thead><tr><th>Student</th><th>Status</th></tr></thead><tbody>`;
    students.forEach(s => {
      html += `<tr><td style="display:flex;align-items:center;gap:var(--space-2);"><div class="avatar avatar-sm avatar-${s.avatar}" style="width:22px;height:22px;font-size:0.55rem">${getUserInitials(s.name)}</div>${s.name}</td>
        <td><select class="form-input" name="status-${s.id}" style="width:auto"><option value="present">✓ Present</option><option value="late">⏰ Late</option><option value="absent">✗ Absent</option></select></td></tr>`;
    });
    html += `</tbody></table></div>
      <div style="display:flex;gap:var(--space-3);justify-content:flex-end;margin-top:var(--space-4);"><button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary">Save</button></div></form>`;
    openModal(`Mark Attendance — ${course.name}`, html);
  },
  async saveAttendance(e, courseId) {
    e.preventDefault(); const f = e.target;
    const students = await Courses.getEnrolledStudents(courseId);
    try {
      await Attendance.markAttendance(courseId, f.date.value, students.map(s => ({ student_id: s.id, status: f[`status-${s.id}`].value })));
      closeModal(); showToast('Saved!', 'success'); App.navigate('attendance');
    } catch (err) { showToast(err.message, 'error'); }
  },
  async addAnnouncement() {
    const courses = await Courses.getByTeacher(Auth.getCurrentUser().id);
    openModal('Post Announcement', `<form onsubmit="TeacherDashboard.saveAnnouncement(event)">
      <div class="form-group"><label class="form-label">Course</label><select class="form-input" name="courseId"><option value="">General</option>${courses.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">Title</label><input class="form-input" name="title" required></div>
      <div class="form-group"><label class="form-label">Content</label><textarea class="form-input" name="content" required></textarea></div>
      <div style="display:flex;gap:var(--space-3);justify-content:flex-end;"><button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary">Post</button></div></form>`);
  },
  async saveAnnouncement(e) {
    e.preventDefault(); const f = e.target;
    try {
      await Announcements.create({ title: f.title.value, content: f.content.value, course_id: f.courseId.value || null, type: f.courseId.value ? 'course' : 'general', priority: 'normal' });
      closeModal(); showToast('Posted!', 'success'); App.navigate('announcements');
    } catch (err) { showToast(err.message, 'error'); }
  }
};
