import { getDataMode, resetDemoData } from '../services/api.js';
import { showToast } from '../components/toast.js';
import { initials } from '../utils/format.js';

const SETTINGS_KEY = 'nimbus.settings.v1';

function loadSettings() {
    try {
        return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
    } catch {
        return {};
    }
}

function saveSettings(patch) {
    const next = { ...loadSettings(), ...patch };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    return next;
}

function applySettings() {
    const settings = loadSettings();

    if (settings.profile) {
        document.getElementById('profile-name').value = settings.profile.name || 'Siddhant Sapkal';
        document.getElementById('profile-email').value = settings.profile.email || 'siddhant@nimbus.app';
        document.getElementById('profile-role').value = settings.profile.role || 'Workspace owner';
        document.getElementById('profile-timezone').value = settings.profile.timezone || 'Asia/Kolkata (GMT+5:30)';
        document.getElementById('profile-avatar').textContent = initials(settings.profile.name || 'Siddhant Sapkal');
        document.querySelector('.profile-name').textContent = settings.profile.name || 'Siddhant Sapkal';
    }

    if (settings.notifications) {
        document.getElementById('notify-payments').checked = settings.notifications.payments !== false;
        document.getElementById('notify-trials').checked = settings.notifications.trials !== false;
        document.getElementById('notify-digest').checked = settings.notifications.digest !== false;
    }

    document.getElementById('data-mode-label').textContent = getDataMode();
    document.getElementById('data-mode-badge').textContent = getDataMode();
}

function applyThemeButtons() {
    const theme = document.documentElement.getAttribute('data-bs-theme') || 'light';
    document.querySelectorAll('[data-theme-choice]').forEach((button) => {
        button.classList.toggle('active', button.dataset.themeChoice === theme);
    });
}

function bindProfile() {
    document.getElementById('profile-form').addEventListener('submit', (event) => {
        event.preventDefault();

        const profile = {
            name: document.getElementById('profile-name').value.trim(),
            email: document.getElementById('profile-email').value.trim(),
            role: document.getElementById('profile-role').value,
            timezone: document.getElementById('profile-timezone').value,
        };

        saveSettings({ profile });
        document.getElementById('profile-avatar').textContent = initials(profile.name);
        document.querySelector('.profile-name').textContent = profile.name;
        document.querySelector('.profile-role').textContent = profile.role;
        showToast('Profile settings saved.');
    });
}

function bindNotifications() {
    const fields = {
        payments: document.getElementById('notify-payments'),
        trials: document.getElementById('notify-trials'),
        digest: document.getElementById('notify-digest'),
    };

    Object.entries(fields).forEach(([key, input]) => {
        input.addEventListener('change', () => {
            saveSettings({
                notifications: {
                    ...(loadSettings().notifications || {}),
                    [key]: input.checked,
                },
            });
            showToast('Notification preferences updated.');
        });
    });
}

function bindTheme() {
    document.querySelectorAll('[data-theme-choice]').forEach((button) => {
        button.addEventListener('click', () => {
            const theme = button.dataset.themeChoice;
            if (typeof window.setTheme === 'function') {
                window.setTheme(theme, true);
            } else {
                document.documentElement.setAttribute('data-bs-theme', theme);
                localStorage.setItem('theme', theme);
            }

            const toggle = document.getElementById('toggle-dark');
            if (toggle) toggle.checked = theme === 'dark';

            applyThemeButtons();
            showToast(`${theme === 'dark' ? 'Dark' : 'Light'} theme enabled.`, 'info');
        });
    });
}

function bindReset() {
    document.getElementById('reset-demo').addEventListener('click', () => {
        resetDemoData();
        showToast('Demo data restored. Reloading…', 'info');
        window.setTimeout(() => window.location.reload(), 850);
    });
}

function init() {
    applySettings();
    applyThemeButtons();
    bindProfile();
    bindNotifications();
    bindTheme();
    bindReset();
}

init();
