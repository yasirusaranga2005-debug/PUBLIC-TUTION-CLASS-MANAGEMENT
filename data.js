// ===== Data Access Layer (API-backed) =====

// These modules now delegate to the API instead of localStorage.
// They provide the same method names as before so dashboard modules stay compatible.

const Courses = {
  async getAll() { return API.get('/courses'); },
  async getById(id) { return API.get(`/courses/${id}`); },
  async getByTeacher(teacherId) { return API.get(`/courses?teacher_id=${teacherId}`); },
  async getByStudent(studentId) { return API.get(`/courses?student_id=${studentId}`); },
  async getEnrolledStudents(courseId) { return API.get(`/courses/${courseId}/students`); },
  async getEnrollmentCount(courseId) { const r = await API.get(`/courses/${courseId}/enrollment-count`); return r.count; },
  async getTeacher(courseId) {
    const course = await API.get(`/courses/${courseId}`);
    if (course && course.teacher_id) return API.get(`/users/${course.teacher_id}`);
    return null;
  },
  async create(data) { return API.post('/courses', data); },
  async update(id, data) { return API.put(`/courses/${id}`, data); },
  async delete(id) { return API.delete(`/courses/${id}`); },
  async enroll(courseId, studentId) { return API.post(`/courses/${courseId}/enroll`, { student_id: studentId }); },
  async unenroll(courseId, studentId) { return API.delete(`/courses/${courseId}/unenroll/${studentId}`); }
};

const Assignments = {
  async getAll() { return API.get('/assignments'); },
  async getById(id) { return API.get(`/assignments/${id}`); },
  async getByCourse(courseId) { return API.get(`/assignments?course_id=${courseId}`); },
  async getByTeacher(teacherId) { return API.get(`/assignments?teacher_id=${teacherId}`); },
  async getByStudent(studentId) { return API.get(`/assignments?student_id=${studentId}`); },
  async getSubmissions(assignmentId) { return API.get(`/assignments/${assignmentId}/submissions`); },
  async getStudentSubmission(assignmentId, studentId) { return API.get(`/assignments/${assignmentId}/submission/${studentId}`); },
  async submitAssignment(assignmentId, studentId, content) { return API.post(`/assignments/${assignmentId}/submit`, { content }); },
  async gradeSubmission(submissionId, score, feedback) { return API.put(`/assignments/submissions/${submissionId}/grade`, { score, feedback }); },
  async getStudentAverage(studentId) { const r = await API.get(`/assignments/student-average/${studentId}`); return r.average; },
  async getPendingCount(teacherId) { const r = await API.get(`/assignments/pending-count/${teacherId}`); return r.count; },
  async create(data) { return API.post('/assignments', data); },
  async update(id, data) { return API.put(`/assignments/${id}`, data); },
  async delete(id) { return API.delete(`/assignments/${id}`); },

  getTypeIcon(type) {
    return { homework: '📄', quiz: '❓', exam: '📋', lab: '🔬', essay: '✍️', worksheet: '📝' }[type] || '📝';
  },

  renderAssignmentRow(a, role, studentId, submission) {
    const dueDate = new Date(a.due_date || a.dueDate);
    const isOverdue = dueDate < new Date();
    const daysLeft = Math.ceil((dueDate - new Date()) / (1000 * 60 * 60 * 24));
    let statusHtml = '', actionsHtml = '';

    if (role === 'teacher') {
      const subCount = a.sub_count || 0;
      const ungraded = a.ungraded_count || 0;
      statusHtml = `<span class="badge badge-${ungraded > 0 ? 'warning' : 'success'}">${subCount} sub${ungraded > 0 ? ` (${ungraded} ungraded)` : ''}</span>`;
      actionsHtml = `
        <button class="btn btn-sm btn-secondary" onclick="TeacherDashboard.viewSubmissions('${a.id}')">View</button>
        <button class="btn btn-sm btn-ghost" onclick="TeacherDashboard.editAssignment('${a.id}')">✏️</button>
        <button class="btn btn-sm btn-ghost text-danger" onclick="TeacherDashboard.deleteAssignment('${a.id}')">🗑️</button>`;
    } else if (role === 'student') {
      const sub = submission;
      if (sub && sub.graded) statusHtml = `<span class="badge badge-success">${sub.score}/${a.max_score || a.maxScore}</span>`;
      else if (sub) statusHtml = `<span class="badge badge-info">Submitted</span>`;
      else if (isOverdue) statusHtml = `<span class="badge badge-danger">Overdue</span>`;
      else { statusHtml = `<span class="badge badge-warning">${daysLeft}d left</span>`; actionsHtml = `<button class="btn btn-sm btn-primary" onclick="StudentDashboard.submitAssignment('${a.id}')">Submit</button>`; }
    }

    return `<tr>
      <td><strong>${a.title}</strong></td>
      <td>${a.course_name || 'N/A'}</td>
      <td><span class="badge badge-purple">${this.getTypeIcon(a.type)} ${a.type || 'task'}</span></td>
      <td><span class="${isOverdue ? 'text-danger' : ''}">${formatDate(a.due_date || a.dueDate)}</span></td>
      <td>${a.max_score || a.maxScore}</td>
      <td>${statusHtml}</td>
      <td>${actionsHtml}</td>
    </tr>`;
  }
};

const Attendance = {
  async markAttendance(courseId, date, records) { return API.post('/attendance', { course_id: courseId, date, records: records.map(r => ({ student_id: r.studentId || r.student_id, status: r.status })) }); },
  async getCourseStats(courseId) { return API.get(`/attendance/course/${courseId}`); },
  async getStudentStats(studentId) { return API.get(`/attendance/student/${studentId}`); },
  async getStudentAttendance(studentId) { return API.get(`/attendance/student/${studentId}/records`); },
  async getByDate(courseId, date) { return API.get(`/attendance/course/${courseId}/date/${date}`); },
  renderAttendanceStatus(status) {
    const badges = { present: '<span class="badge badge-success">✓ Present</span>', late: '<span class="badge badge-warning">⏰ Late</span>', absent: '<span class="badge badge-danger">✗ Absent</span>' };
    return badges[status] || status;
  }
};

const Announcements = {
  async getAll() { return API.get('/announcements'); },
  async getForStudent(studentId) { return API.get(`/announcements?student_id=${studentId}`); },
  async getForTeacher(teacherId) { return API.get(`/announcements?teacher_id=${teacherId}`); },
  async create(data) { return API.post('/announcements', data); },
  async delete(id) { return API.delete(`/announcements/${id}`); },

  renderCard(a) {
    const isHigh = a.priority === 'high';
    return `<div class="card animate-fade-in" style="margin-bottom:var(--space-4);${isHigh ? 'border-color:rgba(255,45,120,0.2);' : ''}">
      ${isHigh ? '<div style="position:absolute;top:0;left:0;right:0;height:2px;background:var(--gradient-danger);border-radius:var(--radius-lg) var(--radius-lg) 0 0;"></div>' : ''}
      <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:var(--space-3);">
        <div style="display:flex;align-items:center;gap:var(--space-3);">
          <div class="avatar avatar-sm avatar-${a.author_avatar || 'cyan'}">${a.author_name ? getUserInitials(a.author_name) : '?'}</div>
          <div><strong style="font-size:var(--font-size-sm);">${a.author_name || 'Unknown'}</strong>
          <span style="font-size:var(--font-size-xs);color:var(--color-text-muted);display:block;">${getRelativeTime(a.created_at)}${a.course_id ? ' • Course' : ' • School-wide'}</span></div>
        </div>
        <div style="display:flex;gap:var(--space-2);">
          ${isHigh ? '<span class="badge badge-danger">Important</span>' : ''}
          <span class="badge badge-${a.type === 'general' ? 'info' : 'purple'}">${a.type === 'general' ? '🌐 General' : '📚 Course'}</span>
        </div>
      </div>
      <h4 style="margin-bottom:var(--space-2);">${a.title}</h4>
      <p style="font-size:var(--font-size-sm);line-height:1.7;">${a.content}</p>
    </div>`;
  }
};

// ===== Utility Functions =====
function formatDate(d) {
  if (!d) return '-';
  const date = new Date(d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatCurrency(n) { return 'Rs. ' + Number(n).toLocaleString(); }
function getUserInitials(name) {
  if (!name) return '?';
  return name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
}
function getRelativeTime(d) {
  if (!d) return '';
  const diff = Date.now() - new Date(d).getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return formatDate(d);
}
function getDayOfWeek() {
  return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()];
}

// Modal helpers
function openModal(title, content) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = content;
  document.getElementById('modal-overlay').classList.add('active');
}
function closeModal() {
  document.getElementById('modal-overlay').classList.remove('active');
}
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 300); }, 3000);
}
