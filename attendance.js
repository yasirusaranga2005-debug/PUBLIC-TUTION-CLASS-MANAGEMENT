// ===== Attendance Module =====
const Attendance = {
    getAll() { return DataStore.getAll('attendance'); },
    getByCourse(courseId) { return this.getAll().filter(a => a.courseId === courseId); },
    getByDate(courseId, date) { return this.getAll().find(a => a.courseId === courseId && a.date === date); },
    markAttendance(courseId, date, records) {
        const existing = this.getByDate(courseId, date);
        if (existing) {
            return DataStore.update('attendance', existing.id, { records });
        }
        return DataStore.add('attendance', { courseId, date, records });
    },
    getStudentAttendance(studentId) {
        const all = this.getAll();
        const result = [];
        all.forEach(a => {
            const rec = a.records.find(r => r.studentId === studentId);
            if (rec) {
                const course = Courses.getById(a.courseId);
                result.push({ ...rec, date: a.date, courseName: course ? course.name : 'Unknown', courseId: a.courseId });
            }
        });
        return result.sort((a, b) => new Date(b.date) - new Date(a.date));
    },
    getStudentStats(studentId) {
        const records = this.getStudentAttendance(studentId);
        const total = records.length;
        const present = records.filter(r => r.status === 'present').length;
        const late = records.filter(r => r.status === 'late').length;
        const absent = records.filter(r => r.status === 'absent').length;
        const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
        return { total, present, late, absent, rate };
    },
    getCourseStats(courseId) {
        const records = this.getByCourse(courseId);
        let totalMarks = 0, presentCount = 0, absentCount = 0, lateCount = 0;
        records.forEach(r => {
            r.records.forEach(s => {
                totalMarks++;
                if (s.status === 'present') presentCount++;
                else if (s.status === 'absent') absentCount++;
                else if (s.status === 'late') lateCount++;
            });
        });
        return { total: totalMarks, present: presentCount, absent: absentCount, late: lateCount, sessions: records.length };
    },
    renderAttendanceStatus(status) {
        const map = {
            present: '<span class="badge badge-success">Present</span>',
            absent: '<span class="badge badge-danger">Absent</span>',
            late: '<span class="badge badge-warning">Late</span>'
        };
        return map[status] || status;
    }
};
