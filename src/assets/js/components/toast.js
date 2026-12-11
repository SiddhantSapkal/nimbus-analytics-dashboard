const ICONS = {
    success: 'bi-check-circle-fill',
    danger: 'bi-exclamation-octagon-fill',
    warning: 'bi-exclamation-triangle-fill',
    info: 'bi-info-circle-fill',
};

function getStack() {
    let stack = document.querySelector('.toast-stack');
    if (!stack) {
        stack = document.createElement('div');
        stack.className = 'toast-stack';
        stack.setAttribute('aria-live', 'polite');
        stack.setAttribute('aria-atomic', 'true');
        document.body.appendChild(stack);
    }
    return stack;
}

export function showToast(message, variant = 'success', duration = 3200) {
    const stack = getStack();
    const toast = document.createElement('div');
    toast.className = `nb-toast ${variant}`;
    toast.setAttribute('role', 'status');

    const icon = document.createElement('i');
    icon.className = `bi ${ICONS[variant] || ICONS.info}`;

    const text = document.createElement('span');
    text.textContent = message;

    toast.append(icon, text);
    stack.appendChild(toast);

    window.setTimeout(() => {
        toast.classList.add('out');
        window.setTimeout(() => toast.remove(), 260);
    }, duration);
}
