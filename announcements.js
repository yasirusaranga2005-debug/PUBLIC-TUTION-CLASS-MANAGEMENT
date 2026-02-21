// ===== Announcements Module — Enhanced =====
const Announcements = {
    getAll() { return DataStore.getAll('announcements').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); },
    getGeneral() { return this.getAll().filter(a => a.type === 'general'); },
    getByCourse(courseId) { return this.getAll().filter(a => a.courseId === courseId); },
    getForStudent(studentId) {
        const courseIds = Courses.getByStudent(studentId).map(c => c.id);
        return this.getAll().filter(a => a.type === 'general' || courseIds.includes(a.courseId));
    },
    getForTeacher(teacherId) {
        const courseIds = Courses.getByTeacher(teacherId).map(c => c.id);
        return this.getAll().filter(a => a.type === 'general' || courseIds.includes(a.courseId));
    },
    create(data) {
        return DataStore.add('announcements', { ...data, createdAt: new Date().toISOString().split('T')[0] });
    },
    delete(id) { DataStore.delete('announcements', id); },

    renderCard(announcement) {
        const author = DataStore.getById('users', announcement.author);
        const course = announcement.courseId ? Courses.getById(announcement.courseId) : null;
        const isHigh = announcement.priority === 'high';

        return `
      <div class="card animate-fade-in" style="margin-bottom:var(--space-4);${isHigh ? 'border-color:rgba(255,45,120,0.2);' : ''}">
        ${isHigh ? '<div style="position:absolute;top:0;left:0;right:0;height:2px;background:var(--gradient-danger);border-radius:var(--radius-lg) var(--radius-lg) 0 0;"></div>' : ''}
        <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:var(--space-3);">
          <div style="display:flex;align-items:center;gap:var(--space-3);">
            <div class="avatar avatar-sm avatar-${author ? author.avatar : 'cyan'}">
              ${author ? getUserInitials(author.name) : '?'}
            </div>
            <div>
              <strong style="font-size:var(--font-size-sm);">${author ? author.name : 'Unknown'}</strong>
              <span style="font-size:var(--font-size-xs);color:var(--color-text-muted);display:block;">
                ${getRelativeTime(announcement.createdAt)}
                ${course ? ` • ${course.name}` : ' • School-wide'}
              </span>
            </div>
          </div>
          <div style="display:flex;gap:var(--space-2);">
            ${isHigh ? '<span class="badge badge-danger">Important</span>' : ''}
            <span class="badge badge-${announcement.type === 'general' ? 'info' : 'purple'}">
              ${announcement.type === 'general' ? '🌐 General' : '📚 Course'}
            </span>
          </div>
        </div>
        <h4 style="margin-bottom:var(--space-2);font-size:var(--font-size-md);">${announcement.title}</h4>
        <p style="font-size:var(--font-size-sm);line-height:1.7;">${announcement.content}</p>
      </div>`;
    }
};
