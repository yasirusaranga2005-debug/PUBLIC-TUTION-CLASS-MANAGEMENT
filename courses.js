// ===== Courses Module =====
const Courses = {
    getAll() {
        return DataStore.getAll('courses');
    },
    getById(id) {
        return DataStore.getById('courses', id);
    },
    getByTeacher(teacherId) {
        return this.getAll().filter(c => c.teacherId === teacherId);
    },
    getByStudent(studentId) {
        const enrollments = DataStore.getAll('enrollments').filter(e => e.studentId === studentId);
        return enrollments.map(e => this.getById(e.courseId)).filter(Boolean);
    },
    getEnrolledStudents(courseId) {
        const enrollments = DataStore.getAll('enrollments').filter(e => e.courseId === courseId);
        const users = DataStore.getAll('users');
        return enrollments.map(e => users.find(u => u.id === e.studentId)).filter(Boolean);
    },
    getEnrollmentCount(courseId) {
        return DataStore.getAll('enrollments').filter(e => e.courseId === courseId).length;
    },
    create(data) {
        return DataStore.add('courses', { ...data, status: 'active' });
    },
    update(id, data) {
        return DataStore.update('courses', id, data);
    },
    delete(id) {
        DataStore.delete('courses', id);
        // Also remove related enrollments
        const enrollments = DataStore.getAll('enrollments').filter(e => e.courseId !== id);
        DataStore.set('enrollments', enrollments);
    },
    enrollStudent(studentId, courseId) {
        const enrollments = DataStore.getAll('enrollments');
        if (!enrollments.find(e => e.studentId === studentId && e.courseId === courseId)) {
            enrollments.push({ studentId, courseId });
            DataStore.set('enrollments', enrollments);
        }
    },
    unenrollStudent(studentId, courseId) {
        const enrollments = DataStore.getAll('enrollments').filter(
            e => !(e.studentId === studentId && e.courseId === courseId)
        );
        DataStore.set('enrollments', enrollments);
    },
    getTeacher(courseId) {
        const course = this.getById(courseId);
        if (!course) return null;
        return DataStore.getById('users', course.teacherId);
    },

    renderCourseCard(course, actions = '') {
        const teacher = this.getTeacher(course.id);
        const enrolled = this.getEnrollmentCount(course.id);
        const colors = ['blue', 'emerald', 'amber', 'purple', 'red'];
        const color = course.color || colors[Math.floor(Math.random() * colors.length)];
        return `
      <div class="card course-card animate-fade-in" data-course-id="${course.id}">
        <div class="stat-card ${color}" style="padding:0;border:none;background:none;">
          <div style="height:3px;background:var(--stat-card-${color}-gradient, linear-gradient(90deg, var(--color-accent-${color}), var(--color-accent-${color})));border-radius:var(--radius-lg) var(--radius-lg) 0 0;"></div>
        </div>
        <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:var(--space-3);">
          <div>
            <h4 style="margin-bottom:var(--space-1);">${course.name}</h4>
            <span class="badge badge-info">${course.code}</span>
          </div>
          <span class="badge badge-${course.status === 'active' ? 'success' : 'warning'}">${course.status}</span>
        </div>
        <p style="font-size:var(--font-size-sm);margin-bottom:var(--space-4);">${course.description}</p>
        <div style="display:flex;gap:var(--space-4);font-size:var(--font-size-xs);color:var(--color-text-muted);margin-bottom:var(--space-3);">
          <span>👩‍🏫 ${teacher ? teacher.name : 'Unassigned'}</span>
          <span>👨‍🎓 ${enrolled} students</span>
        </div>
        <div style="font-size:var(--font-size-xs);color:var(--color-text-muted);margin-bottom:var(--space-4);">
          📅 ${course.schedule || 'No schedule set'}
        </div>
        ${actions ? `<div style="display:flex;gap:var(--space-2);flex-wrap:wrap;">${actions}</div>` : ''}
      </div>`;
    }
};
