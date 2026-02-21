// ===== Profile Settings — Shared for Teacher & Student =====
const ProfileSettings = {

    async render() {
        const user = Auth.getCurrentUser();
        // Fetch fresh data from server
        const fresh = await API.get(`/users/${user.id}`);
        if (!fresh) return;

        document.getElementById('content-area').innerHTML = `
      <div style="max-width:700px;margin:0 auto;">

        <!-- Avatar + identity card -->
        <div class="card animate-fade-in" style="margin-bottom:var(--space-6);display:flex;align-items:center;gap:var(--space-6);">
          <div class="avatar" style="width:80px;height:80px;font-size:2rem;flex-shrink:0;background:var(--gradient-primary);border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;box-shadow:0 0 24px rgba(0,212,255,0.3);">${getUserInitials(fresh.name)}</div>
          <div>
            <h2 style="margin-bottom:4px;">${fresh.name}</h2>
            <div style="display:flex;gap:var(--space-2);flex-wrap:wrap;align-items:center;">
              <span class="badge badge-info">${fresh.role.charAt(0).toUpperCase() + fresh.role.slice(1)}</span>
              ${fresh.subject ? `<span class="badge badge-purple">📚 ${fresh.subject}</span>` : ''}
              ${fresh.grade ? `<span class="badge badge-lime">Grade ${fresh.grade}</span>` : ''}
              <span style="font-size:var(--font-size-xs);color:var(--color-text-muted);">@${fresh.username}</span>
            </div>
          </div>
        </div>

        <!-- Profile Info Form -->
        <div class="card animate-fade-in delay-2" style="margin-bottom:var(--space-6);">
          <h3 class="card-title" style="margin-bottom:var(--space-5);">✏️ Edit Profile</h3>
          <form id="profile-info-form" onsubmit="ProfileSettings.saveInfo(event)">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--space-4);">
              <div class="form-group">
                <label class="form-label">Full Name</label>
                <input class="form-input" name="name" value="${fresh.name}" required>
              </div>
              <div class="form-group">
                <label class="form-label">Email</label>
                <input class="form-input" name="email" type="email" value="${fresh.email || ''}">
              </div>
              <div class="form-group">
                <label class="form-label">Phone Number</label>
                <input class="form-input" name="phone" value="${fresh.phone || ''}" placeholder="+94 77 XXX XXXX">
              </div>
              ${fresh.role === 'teacher' ? `
              <div class="form-group">
                <label class="form-label">Subject</label>
                <input class="form-input" name="subject" value="${fresh.subject || ''}" placeholder="e.g. Mathematics">
              </div>` : ''}
              ${fresh.role === 'student' ? `
              <div class="form-group">
                <label class="form-label">Grade</label>
                <select class="form-input" name="grade">
                  <option value="10" ${fresh.grade === '10' ? 'selected' : ''}>Grade 10</option>
                  <option value="11" ${fresh.grade === '11' ? 'selected' : ''}>Grade 11</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Parent's Phone</label>
                <input class="form-input" name="parentPhone" value="${fresh.parent_phone || ''}" placeholder="+94 77 XXX XXXX">
              </div>` : ''}
            </div>
            <div style="display:flex;justify-content:flex-end;margin-top:var(--space-2);">
              <button type="submit" class="btn btn-primary">💾 Save Changes</button>
            </div>
          </form>
        </div>

        <!-- Change Password Form -->
        <div class="card animate-fade-in delay-3">
          <h3 class="card-title" style="margin-bottom:var(--space-5);">🔒 Change Password</h3>
          <form id="profile-password-form" onsubmit="ProfileSettings.savePassword(event)">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--space-4);">
              <div class="form-group" style="grid-column:1/-1;">
                <label class="form-label">Current Password</label>
                <input class="form-input" name="currentPassword" type="password" required placeholder="Enter current password" autocomplete="current-password">
              </div>
              <div class="form-group">
                <label class="form-label">New Password</label>
                <input class="form-input" name="newPassword" type="password" required placeholder="At least 6 characters" autocomplete="new-password" minlength="6">
              </div>
              <div class="form-group">
                <label class="form-label">Confirm New Password</label>
                <input class="form-input" name="confirmPassword" type="password" required placeholder="Repeat new password" autocomplete="new-password">
              </div>
            </div>
            <div style="margin-top:var(--space-2);">
              <div id="password-strength-bar" style="display:none;margin-bottom:var(--space-3);">
                <div style="font-size:var(--font-size-xs);color:var(--color-text-muted);margin-bottom:4px;">Password strength: <span id="strength-label">-</span></div>
                <div class="progress-bar"><div class="progress-fill" id="strength-fill" style="width:0%;transition:width 0.3s,background 0.3s;"></div></div>
              </div>
              <div style="display:flex;justify-content:flex-end;">
                <button type="submit" class="btn btn-primary">🔑 Update Password</button>
              </div>
            </div>
          </form>
        </div>

      </div>`;

        // Password strength meter
        document.querySelector('[name="newPassword"]').addEventListener('input', (e) => {
            const v = e.target.value;
            const bar = document.getElementById('password-strength-bar');
            const fill = document.getElementById('strength-fill');
            const label = document.getElementById('strength-label');
            if (!v) { bar.style.display = 'none'; return; }
            bar.style.display = 'block';
            let score = 0;
            if (v.length >= 6) score++;
            if (v.length >= 10) score++;
            if (/[A-Z]/.test(v)) score++;
            if (/[0-9]/.test(v)) score++;
            if (/[^A-Za-z0-9]/.test(v)) score++;
            const levels = [
                { pct: '20%', color: 'var(--color-accent-magenta)', text: 'Very weak' },
                { pct: '40%', color: 'var(--color-accent-orange)', text: 'Weak' },
                { pct: '60%', color: 'var(--color-accent-gold)', text: 'Fair' },
                { pct: '80%', color: 'var(--color-accent-lime)', text: 'Strong' },
                { pct: '100%', color: 'var(--color-accent-cyan)', text: 'Excellent' }
            ];
            const lvl = levels[Math.min(score - 1, 4)] || levels[0];
            fill.style.width = lvl.pct;
            fill.style.background = lvl.color;
            label.textContent = lvl.text;
            label.style.color = lvl.color;
        });
    },

    async saveInfo(e) {
        e.preventDefault();
        const f = e.target;
        const user = Auth.getCurrentUser();
        const btn = f.querySelector('[type="submit"]');
        btn.textContent = 'Saving...'; btn.disabled = true;
        try {
            const payload = {
                name: f.name.value,
                email: f.email.value,
                phone: f.phone.value
            };
            if (f.subject) payload.subject = f.subject.value;
            if (f.grade) payload.grade = f.grade.value;
            if (f.parentPhone) payload.parentPhone = f.parentPhone.value;

            const updated = await API.put(`/users/${user.id}`, payload);
            // Update cached user
            const stored = Auth.getCurrentUser();
            sessionStorage.setItem('user', JSON.stringify({ ...stored, ...updated }));

            // Refresh sidebar name/avatar
            document.getElementById('user-name').textContent = updated.name;
            document.getElementById('user-avatar').textContent = getUserInitials(updated.name);

            showToast('Profile updated successfully! ✅', 'success');
            btn.textContent = '💾 Save Changes';
            btn.disabled = false;
            // Re-render to reflect changes
            await ProfileSettings.render();
        } catch (err) {
            showToast(err.message || 'Update failed', 'error');
            btn.textContent = '💾 Save Changes'; btn.disabled = false;
        }
    },

    async savePassword(e) {
        e.preventDefault();
        const f = e.target;
        const newPwd = f.newPassword.value;
        const confirmPwd = f.confirmPassword.value;
        const currentPwd = f.currentPassword.value;

        if (newPwd !== confirmPwd) {
            showToast('New passwords do not match', 'error'); return;
        }
        if (newPwd.length < 6) {
            showToast('Password must be at least 6 characters', 'error'); return;
        }

        const btn = f.querySelector('[type="submit"]');
        btn.textContent = 'Updating...'; btn.disabled = true;

        try {
            // Verify current password by attempting login
            const user = Auth.getCurrentUser();
            await API.post('/auth/verify-password', { userId: user.id, password: currentPwd });
            // Update password
            await API.put(`/users/${user.id}`, { password: newPwd });
            showToast('Password updated successfully! 🔑', 'success');
            f.reset();
            document.getElementById('password-strength-bar').style.display = 'none';
        } catch (err) {
            showToast(err.message || 'Password update failed', 'error');
        }
        btn.textContent = '🔑 Update Password'; btn.disabled = false;
    }
};
