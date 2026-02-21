// ===== Student Dashboard — API-backed =====
const StudentDashboard = {
  async render(section = 'overview') {
    const sections = { overview: this.renderOverview, 'my-courses': this.renderMyCourses, assignments: this.renderAssignments, grades: this.renderGrades, timetable: this.renderTimetable, attendance: this.renderAttendance, announcements: this.renderAnnouncements, profile: () => ProfileSettings.render() };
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
    const data = await API.get('/dashboard/student');
    document.getElementById('content-area').innerHTML = `
      <div class="stats-grid">
        <div class="stat-card cyan animate-fade-in delay-1"><div class="stat-icon">📚</div><div class="stat-value" data-count="${data.courses.length}">0</div><div class="stat-label">Enrolled Courses</div></div>
        <div class="stat-card orange animate-fade-in delay-2"><div class="stat-icon">📝</div><div class="stat-value" data-count="${data.pending.length}">0</div><div class="stat-label">Pending Assignments</div></div>
        <div class="stat-card lime animate-fade-in delay-3"><div class="stat-icon">🏆</div><div class="stat-value">${data.average !== null ? data.average + '%' : 'N/A'}</div><div class="stat-label">Average Grade</div>
          ${data.average !== null ? `<div class="stat-change ${data.average >= 70 ? 'up' : 'down'}">${data.average >= 70 ? '↑ Good' : '↓ Needs work'}</div>` : ''}</div>
        <div class="stat-card violet animate-fade-in delay-4"><div class="stat-icon">📊</div><div class="stat-value">${data.attStats.rate}%</div><div class="stat-label">Attendance Rate</div>
          <div class="stat-change ${data.attStats.rate >= 80 ? 'up' : 'down'}">${data.attStats.rate >= 80 ? '↑ Great' : '↓ Improve'}</div></div>
      </div>
      <div class="content-grid">
        <div class="card animate-fade-in delay-3">
          <div class="card-header"><h3 class="card-title">📅 Today's Classes</h3><span class="badge badge-info">${data.today}</span></div>
          ${data.todaySlots.length > 0 ? data.todaySlots.map(s => `<div style="display:flex;align-items:center;gap:var(--space-3);padding:var(--space-3) 0;border-bottom:1px solid var(--color-border);">
            <div style="min-width:60px;font-size:var(--font-size-xs);color:var(--color-accent-cyan);font-weight:600;">${s.time_slot.split(' - ')[0]}</div>
            <div style="flex:1"><strong style="font-size:var(--font-size-sm);">${s.course_name}</strong>
            <span style="font-size:var(--font-size-xs);color:var(--color-text-muted);display:block;">${s.teacher_name || ''} • ${s.room}</span></div></div>`).join('')
        : '<div class="empty-state"><p class="empty-state-text">No classes today! 🎉</p></div>'}
        </div>
        <div class="card animate-fade-in delay-4">
          <div class="card-header"><h3 class="card-title">📝 Due Soon</h3><button class="btn btn-sm btn-secondary" onclick="App.navigate('assignments')">View All →</button></div>
          ${data.pending.length > 0 ? data.pending.slice(0, 5).map(a => {
          const daysLeft = Math.ceil((new Date(a.due_date) - new Date()) / (1000 * 60 * 60 * 24)); return `<div style="display:flex;align-items:center;justify-content:space-between;padding:var(--space-3) 0;border-bottom:1px solid var(--color-border);">
            <div><strong style="font-size:var(--font-size-sm);">${a.title}</strong><span style="font-size:var(--font-size-xs);color:var(--color-text-muted);display:block;">${a.course_name} • <span class="${daysLeft <= 2 ? 'text-danger' : ''}">${daysLeft} days left</span></span></div>
            <button class="btn btn-sm btn-primary" onclick="StudentDashboard.submitAssignment('${a.id}')">Submit</button></div>`;
        }).join('')
        : '<div class="empty-state"><p class="empty-state-text">All caught up! 🎉</p></div>'}
        </div>
        <div class="card animate-fade-in delay-5">
          <div class="card-header"><h3 class="card-title">🏆 Grade Overview</h3></div>
          ${(await Promise.all(data.courses.map(async c => {
          const assignments = await Assignments.getByCourse(c.id); const user = Auth.getCurrentUser(); let gradedCount = 0, total = 0;
          for (const a of assignments) { const sub = await Assignments.getStudentSubmission(a.id, user.id); if (sub && sub.graded) { gradedCount++; total += (sub.score / a.max_score) * 100; } }
          const avg = gradedCount > 0 ? Math.round(total / gradedCount) : null;
          return `<div style="margin-bottom:var(--space-4);"><div style="display:flex;justify-content:space-between;margin-bottom:var(--space-2);"><span style="font-size:var(--font-size-sm);font-weight:500;">${c.name}</span><span style="font-size:var(--font-size-xs);font-weight:600;color:${avg && avg >= 70 ? 'var(--color-accent-lime)' : avg && avg >= 50 ? 'var(--color-accent-gold)' : 'var(--color-accent-magenta)'};">${avg !== null ? avg + '%' : 'N/A'}</span></div><div class="progress-bar"><div class="progress-fill" style="width:${avg || 0}%"></div></div></div>`;
        }))).join('')}
        </div>
        <div class="card animate-fade-in delay-6">
          <div class="card-header"><h3 class="card-title">📢 Announcements</h3><button class="btn btn-sm btn-secondary" onclick="App.navigate('announcements')">View All →</button></div>
          ${data.announcements.map(a => `<div style="padding:var(--space-3) 0;border-bottom:1px solid var(--color-border);">
            ${a.priority === 'high' ? '<span class="badge badge-danger">!</span>' : ''}
            <strong style="font-size:var(--font-size-sm);">${a.title}</strong>
            <p style="font-size:var(--font-size-xs);margin-top:2px;">${a.content.substring(0, 80)}...</p>
            <span style="font-size:var(--font-size-xs);color:var(--color-text-muted);">${getRelativeTime(a.created_at)}</span></div>`).join('')}
        </div>
      </div>`;
  },

  async renderMyCourses() {
    const user = Auth.getCurrentUser();
    const courses = await Courses.getByStudent(user.id);
    const cards = [];
    for (const c of courses) {
      const assignCount = (await Assignments.getByCourse(c.id)).length;
      cards.push(`<div class="card animate-fade-in">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:var(--space-3);">
          <div><h4 style="margin-bottom:var(--space-1);">${c.name}</h4><span class="badge badge-info">${c.code}</span> <span class="badge badge-purple">Grade ${c.grade}</span></div>
          <span class="badge badge-success">${c.status}</span></div>
        <p style="font-size:var(--font-size-sm);margin-bottom:var(--space-4);">${c.description || ''}</p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--space-2);font-size:var(--font-size-xs);color:var(--color-text-muted);">
          <span>👩‍🏫 ${c.teacher_name || 'TBA'}</span><span>📝 ${assignCount} assignments</span>
          <span>📅 ${c.schedule || '-'}</span><span>💰 ${formatCurrency(c.fee || 0)}</span></div></div>`);
    }
    document.getElementById('content-area').innerHTML = `<div class="page-header"><h3>📚 My Courses</h3></div><div class="content-grid">${cards.join('')}</div>
      ${courses.length === 0 ? '<div class="empty-state"><div class="empty-state-icon">📚</div><p class="empty-state-text">Not enrolled in any courses</p></div>' : ''}`;
  },

  async renderAssignments() {
    const user = Auth.getCurrentUser();
    const assignments = await Assignments.getByStudent(user.id);
    const rows = [];
    for (const a of assignments) {
      const course = await Courses.getById(a.course_id);
      const sub = await Assignments.getStudentSubmission(a.id, user.id);
      a.course_name = course ? course.name : '-';
      rows.push(Assignments.renderAssignmentRow(a, 'student', user.id, sub));
    }
    document.getElementById('content-area').innerHTML = `
      <div class="page-header"><h3>📝 My Assignments</h3></div>
      <div class="card animate-fade-in"><div class="table-wrapper"><table class="table">
        <thead><tr><th>Title</th><th>Course</th><th>Type</th><th>Due Date</th><th>Max</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${rows.join('')}</tbody>
      </table></div></div>`;
  },

  async renderGrades() {
    const user = Auth.getCurrentUser();
    const courses = await Courses.getByStudent(user.id);
    const avg = await Assignments.getStudentAverage(user.id);
    const sections = [];
    for (const c of courses) {
      const assignments = await Assignments.getByCourse(c.id);
      if (!assignments.length) continue;
      const rows = [];
      for (const a of assignments) {
        const sub = await Assignments.getStudentSubmission(a.id, user.id);
        const pct = sub && sub.graded ? Math.round((sub.score / a.max_score) * 100) : null;
        rows.push(`<tr><td>${a.title}</td><td><span class="badge badge-purple">${a.type || 'task'}</span></td><td>${a.max_score}</td>
          <td>${sub && sub.graded ? `<strong>${sub.score}</strong>` : (sub ? '<span class="badge badge-warning">Pending</span>' : 'Not submitted')}</td>
          <td>${pct !== null ? `<span class="badge badge-${pct >= 70 ? 'success' : pct >= 50 ? 'warning' : 'danger'}">${pct}%</span>` : '-'}</td>
          <td style="font-size:var(--font-size-xs);color:var(--color-text-muted);max-width:150px;">${sub && sub.feedback ? sub.feedback : '-'}</td></tr>`);
      }
      sections.push(`<div class="card animate-fade-in" style="margin-bottom:var(--space-4);">
        <h4 style="margin-bottom:var(--space-3);">${c.name} <span class="badge badge-info">${c.code}</span></h4>
        <div class="table-wrapper"><table class="table"><thead><tr><th>Assignment</th><th>Type</th><th>Max</th><th>Score</th><th>%</th><th>Feedback</th></tr></thead><tbody>${rows.join('')}</tbody></table></div></div>`);
    }
    document.getElementById('content-area').innerHTML = `
      <div class="page-header"><h3>🏆 My Grades</h3>
        <div style="text-align:right;"><span style="font-size:var(--font-size-sm);color:var(--color-text-muted);">Overall Average</span>
          <div style="font-size:var(--font-size-3xl);font-weight:var(--font-weight-black);color:${avg && avg >= 70 ? 'var(--color-accent-lime)' : avg && avg >= 50 ? 'var(--color-accent-gold)' : 'var(--color-accent-magenta)'};">${avg !== null ? avg + '%' : 'N/A'}</div></div></div>
      ${sections.join('')}`;
  },

  async renderTimetable() {
    const user = Auth.getCurrentUser();
    const timetable = await API.get(`/timetable?student_id=${user.id}`);
    const today = getDayOfWeek();
    document.getElementById('content-area').innerHTML = `
      <div class="page-header"><h3>📅 My Timetable</h3></div>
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
    const user = Auth.getCurrentUser();
    const stats = await Attendance.getStudentStats(user.id);
    const records = await Attendance.getStudentAttendance(user.id);
    document.getElementById('content-area').innerHTML = `
      <div class="page-header"><h3>📋 My Attendance</h3></div>
      <div class="stats-grid" style="margin-bottom:var(--space-6);">
        <div class="stat-card lime animate-fade-in delay-1"><div class="stat-icon">✓</div><div class="stat-value" data-count="${stats.present}">0</div><div class="stat-label">Present</div></div>
        <div class="stat-card gold animate-fade-in delay-2"><div class="stat-icon">⏰</div><div class="stat-value" data-count="${stats.late}">0</div><div class="stat-label">Late</div></div>
        <div class="stat-card magenta animate-fade-in delay-3"><div class="stat-icon">✗</div><div class="stat-value" data-count="${stats.absent}">0</div><div class="stat-label">Absent</div></div>
        <div class="stat-card cyan animate-fade-in delay-4"><div class="stat-icon">📊</div><div class="stat-value">${stats.rate}%</div><div class="stat-label">Rate</div></div>
      </div>
      <div class="card animate-fade-in"><div class="table-wrapper"><table class="table">
        <thead><tr><th>Date</th><th>Course</th><th>Status</th></tr></thead>
        <tbody>${records.map(r => `<tr><td>${formatDate(r.date)}</td><td>${r.course_name}</td><td>${Attendance.renderAttendanceStatus(r.status)}</td></tr>`).join('')}</tbody>
      </table></div></div>`;
  },

  async renderAnnouncements() {
    const user = Auth.getCurrentUser();
    const announcements = await Announcements.getForStudent(user.id);
    document.getElementById('content-area').innerHTML = `<div class="page-header"><h3>📢 Announcements</h3></div>
      ${announcements.map(a => Announcements.renderCard(a)).join('')}`;
  },

  async submitAssignment(id) {
    const a = await Assignments.getById(id);
    const course = await Courses.getById(a.course_id);
    openModal('Submit Assignment', `<div style="margin-bottom:var(--space-4);">
      <h4 style="margin-bottom:var(--space-1);">${a.title}</h4>
      <div style="font-size:var(--font-size-xs);color:var(--color-text-muted);">${course ? course.name : ''} • Due: ${formatDate(a.due_date)} • Max: ${a.max_score}</div>
      <p style="font-size:var(--font-size-sm);margin-top:var(--space-2);padding:var(--space-3);background:rgba(255,255,255,0.03);border-radius:var(--radius-sm);border:1px solid var(--color-border);">${a.description || ''}</p></div>
      <form onsubmit="StudentDashboard.saveSubmission(event,'${id}')">
        <div class="form-group"><label class="form-label">Your Answer</label><textarea class="form-input" name="content" required placeholder="Type your answer..." style="min-height:120px"></textarea></div>
        <div style="display:flex;gap:var(--space-3);justify-content:flex-end;"><button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button><button type="submit" class="btn btn-primary">Submit →</button></div></form>`);
  },
  async saveSubmission(e, id) {
    e.preventDefault();
    try {
      await Assignments.submitAssignment(id, Auth.getCurrentUser().id, e.target.content.value);
      closeModal(); showToast('Submitted!', 'success'); App.navigate('assignments');
    } catch (err) { showToast(err.message, 'error'); }
  }
};
