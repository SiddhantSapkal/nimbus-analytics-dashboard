/**
 * Shared formatting and DOM helpers.
 * All user-provided values are escaped before being inserted with innerHTML.
 */

export function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

const currencyFormatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
});

const currencyPreciseFormatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat('en-US');

export function formatCurrency(value, precise = false) {
    return (precise ? currencyPreciseFormatter : currencyFormatter).format(Number(value) || 0);
}

export function formatCompactCurrency(value) {
    const number = Number(value) || 0;
    if (number >= 1000000) return `$${(number / 1000000).toFixed(1)}m`;
    if (number >= 1000) return `$${(number / 1000).toFixed(1)}k`;
    return formatCurrency(number);
}

export function formatNumber(value) {
    return numberFormatter.format(Number(value) || 0);
}

export function formatPercent(value, digits = 1) {
    return `${Number(value).toFixed(digits)}%`;
}

export function formatDate(value, options = {}) {
    if (!value) return '—';
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        ...options,
    }).format(date);
}

export function formatDateShort(value) {
    return formatDate(value, { year: undefined });
}

export function initials(name) {
    return String(name || '')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();
}

export function planClass(plan) {
    return String(plan || '').toLowerCase().replace(/\s+/g, '-');
}

export function debounce(fn, wait = 220) {
    let timeout;
    return (...args) => {
        window.clearTimeout(timeout);
        timeout = window.setTimeout(() => fn(...args), wait);
    };
}

export function downloadCsv(filename, rows) {
    const csv = rows
        .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
        .join('\r\n');

    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

export function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}
