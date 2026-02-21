// ===== Main Application Router — API-backed =====
const App = {
    currentSection: 'overview',

    async init() {
        if (!Auth.requireAuth()) return;
        const user = Auth.getCurrentUser();

        document.getElementById('user-avatar').textContent = getUserInitials(user.name);
        document.getElementById('user-avatar').className = `avatar avatar-${user.avatar || 'cyan'}`;
        document.getElementById('user-name').textContent = user.name;
        const roleLabels = { admin: 'Administrator', teacher: 'Teacher', student: 'Student' };
        document.getElementById('user-role').textContent = roleLabels[user.role] || user.role;

        await this.buildNav(user.role);

        document.getElementById('logout-btn').addEventListener('click', () => Auth.logout());
        document.getElementById('modal-close').addEventListener('click', closeModal);
        document.getElementById('modal-overlay').addEventListener('click', (e) => { if (e.target === e.currentTarget) closeModal(); });
        document.getElementById('menu-toggle').addEventListener('click', () => { document.getElementById('sidebar').classList.toggle('open'); });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

        await this.navigate('overview');
    },

    async buildNav(role) {
        const navItems = {
            admin: [
                { section: 'overview', icon: '📊', label: 'Dashboard' },
                { section: 'teachers', icon: '👩‍🏫', label: 'Teachers' },
                { section: 'students', icon: '👨‍🎓', label: 'Students' },
                { section: 'courses', icon: '📚', label: 'Courses' },
                { section: 'timetable', icon: '📅', label: 'Timetable' },
                { section: 'attendance', icon: '📋', label: 'Attendance' },
                { section: 'announcements', icon: '📢', label: 'Announcements' }
            ],
            teacher: [
                { section: 'overview', icon: '📊', label: 'Dashboard' },
                { section: 'my-courses', icon: '📚', label: 'My Courses' },
                { section: 'assignments', icon: '📝', label: 'Assignments' },
                { section: 'timetable', icon: '📅', label: 'Timetable' },
                { section: 'attendance', icon: '📋', label: 'Attendance' },
                { section: 'announcements', icon: '📢', label: 'Announcements' },
                { section: 'profile', icon: '👤', label: 'Profile Settings' }
            ],
            student: [
                { section: 'overview', icon: '📊', label: 'Dashboard' },
                { section: 'my-courses', icon: '📚', label: 'My Courses' },
                { section: 'assignments', icon: '📝', label: 'Assignments' },
                { section: 'grades', icon: '🏆', label: 'Grades' },
                { section: 'timetable', icon: '📅', label: 'Timetable' },
                { section: 'attendance', icon: '📋', label: 'Attendance' },
                { section: 'announcements', icon: '📢', label: 'Announcements' },
                { section: 'profile', icon: '👤', label: 'Profile Settings' }
            ]
        };

        const items = navItems[role] || navItems.student;
        let pendingCount = 0;
        if (role === 'teacher') {
            try { pendingCount = await Assignments.getPendingCount(Auth.getCurrentUser().id); } catch { }
        }

        document.getElementById('sidebar-nav').innerHTML = `
      <div class="nav-section-title">Main Menu</div>
      ${items.map((item, i) => `
        <div class="nav-item ${item.section === 'overview' ? 'active' : ''} animate-fade-in-left delay-${i + 1}" data-section="${item.section}" onclick="App.navigate('${item.section}')">
          <span class="nav-item-icon">${item.icon}</span><span>${item.label}</span>
          ${item.section === 'assignments' && pendingCount > 0 ? `<span class="nav-item-badge">${pendingCount}</span>` : ''}
        </div>`).join('')}`;
    },

    async navigate(section) {
        this.currentSection = section;
        const user = Auth.getCurrentUser();

        document.querySelectorAll('.nav-item').forEach(i => i.classList.toggle('active', i.dataset.section === section));

        const titles = {
            overview: ['Dashboard', `Welcome back, ${user.name.split(' ')[0]}! 👋`],
            teachers: ['Teachers', 'Manage teaching staff'],
            students: ['Students', 'Manage student records'],
            courses: ['Courses', 'Manage course catalog'],
            'my-courses': ['My Courses', 'View your enrolled courses'],
            assignments: ['Assignments', 'Manage assignments & submissions'],
            grades: ['Grades', 'View academic performance'],
            timetable: ['Timetable', 'Weekly class schedule'],
            attendance: ['Attendance', 'Track attendance records'],
            announcements: ['Announcements', 'Stay updated with news'],
            profile: ['Profile Settings', 'Update your info & password']
        };
        const [title, subtitle] = titles[section] || ['Dashboard', ''];
        document.getElementById('page-title').textContent = title;
        document.getElementById('page-subtitle').textContent = subtitle;

        // Show loading
        document.getElementById('content-area').innerHTML = '<div style="display:flex;justify-content:center;padding:var(--space-8);"><div class="spinner"></div></div>';

        try {
            if (user.role === 'admin') await AdminDashboard.render(section);
            else if (user.role === 'teacher') await TeacherDashboard.render(section);
            else await StudentDashboard.render(section);
        } catch (err) {
            console.error('Navigation error:', err);
            document.getElementById('content-area').innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚠️</div><p class="empty-state-text">Error loading: ${err.message}</p></div>`;
        }

        document.getElementById('sidebar').classList.remove('open');
    }
};

document.addEventListener('DOMContentLoaded', () => App.init());
