// ===== Assignments Module — Enhanced =====
const Assignments = {
    getAll() { return DataStore.getAll('assignments'); },
    getById(id) { return DataStore.getById('assignments', id); },
    getByCourse(courseId) { return this.getAll().filter(a => a.courseId === courseId); },
    getByTeacher(teacherId) {
        const courseIds = Courses.getByTeacher(teacherId).map(c => c.id);
        return this.getAll().filter(a => courseIds.includes(a.courseId));
    },
    getByStudent(studentId) {
        const courseIds = Courses.getByStudent(studentId).map(c => c.id);
        return this.getAll().filter(a => courseIds.includes(a.courseId));
    },
    create(data) {
        return DataStore.add('assignments', { ...data, status: 'active', createdAt: new Date().toISOString().split('T')[0] });
    },
    update(id, data) { return DataStore.update('assignments', id, data); },
    delete(id) {
        DataStore.delete('assignments', id);
        DataStore.set('submissions', DataStore.getAll('submissions').filter(s => s.assignmentId !== id));
    },
    getSubmissions(assignmentId) { return DataStore.getAll('submissions').filter(s => s.assignmentId === assignmentId); },
    getStudentSubmission(assignmentId, studentId) { return DataStore.getAll('submissions').find(s => s.assignmentId === assignmentId && s.studentId === studentId); },
    submitAssignment(assignmentId, studentId, content) {
        const existing = this.getStudentSubmission(assignmentId, studentId);
        if (existing) return DataStore.update('submissions', existing.id, { content, submittedAt: new Date().toISOString().split('T')[0] });
        return DataStore.add('submissions', { assignmentId, studentId, content, submittedAt: new Date().toISOString().split('T')[0], score: null, graded: false, feedback: '' });
    },
    gradeSubmission(submissionId, score, feedback) {
        return DataStore.update('submissions', submissionId, { score, graded: true, feedback: feedback || '' });
    },
    getPendingCount(teacherId) {
        let count = 0;
        this.getByTeacher(teacherId).forEach(a => { count += this.getSubmissions(a.id).filter(s => !s.graded).length; });
        return count;
    },
    getStudentAverage(studentId) {
        const subs = DataStore.getAll('submissions').filter(s => s.studentId === studentId && s.graded);
        if (!subs.length) return null;
        const total = subs.reduce((sum, s) => {
            const a = this.getById(s.assignmentId);
            return sum + (s.score / (a ? a.maxScore : 100)) * 100;
        }, 0);
        return Math.round(total / subs.length);
    },

    getTypeIcon(type) {
        const icons = { homework: '📄', quiz: '❓', exam: '📋', lab: '🔬', essay: '✍️', worksheet: '📝' };
        return icons[type] || '📝';
    },

    renderAssignmentRow(assignment, role, studentId) {
        const course = Courses.getById(assignment.courseId);
        const dueDate = new Date(assignment.dueDate);
        const isOverdue = dueDate < new Date();
        const subs = this.getSubmissions(assignment.id);
        const daysLeft = Math.ceil((dueDate - new Date()) / (1000 * 60 * 60 * 24));

        let statusHtml = '', actionsHtml = '';

        if (role === 'teacher') {
            const ungraded = subs.filter(s => !s.graded).length;
            statusHtml = `<span class="badge badge-${ungraded > 0 ? 'warning' : 'success'}">${subs.length} submitted${ungraded > 0 ? ` (${ungraded} ungraded)` : ''}</span>`;
            actionsHtml = `
        <button class="btn btn-sm btn-secondary" onclick="TeacherDashboard.viewSubmissions('${assignment.id}')">View</button>
        <button class="btn btn-sm btn-ghost" onclick="TeacherDashboard.editAssignment('${assignment.id}')">✏️</button>
        <button class="btn btn-sm btn-ghost text-danger" onclick="TeacherDashboard.deleteAssignment('${assignment.id}')">🗑️</button>`;
        } else if (role === 'student') {
            const sub = studentId ? this.getStudentSubmission(assignment.id, studentId) : null;
            if (sub && sub.graded) {
                statusHtml = `<span class="badge badge-success">${sub.score}/${assignment.maxScore}</span>`;
            } else if (sub) {
                statusHtml = `<span class="badge badge-info">Submitted</span>`;
            } else if (isOverdue) {
                statusHtml = `<span class="badge badge-danger">Overdue</span>`;
            } else {
                statusHtml = `<span class="badge badge-warning">${daysLeft}d left</span>`;
                actionsHtml = `<button class="btn btn-sm btn-primary" onclick="StudentDashboard.submitAssignment('${assignment.id}')">Submit</button>`;
            }
        }

        return `<tr>
      <td><strong>${assignment.title}</strong></td>
      <td>${course ? course.name : 'N/A'}</td>
      <td><span class="badge badge-purple">${this.getTypeIcon(assignment.type)} ${assignment.type || 'task'}</span></td>
      <td><span class="${isOverdue ? 'text-danger' : ''}">${formatDate(assignment.dueDate)}</span></td>
      <td>${assignment.maxScore}</td>
      <td>${statusHtml}</td>
      <td>${actionsHtml}</td>
    </tr>`;
    }
};
