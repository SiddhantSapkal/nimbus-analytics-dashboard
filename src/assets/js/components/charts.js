import ApexCharts from 'apexcharts';

export const COLORS = {
    primary: '#6366f1',
    primaryLight: '#818cf8',
    teal: '#14b8a6',
    amber: '#f59e0b',
    pink: '#ec4899',
    slate: '#94a3b8',
    red: '#ef4444',
};

export function themeMode() {
    return document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'dark' : 'light';
}

export function chartColors() {
    const dark = themeMode() === 'dark';
    return {
        text: dark ? '#94a3b8' : '#6b7891',
        grid: dark ? '#243148' : '#e9edf5',
        tooltip: dark ? '#121a2b' : '#ffffff',
    };
}

export function baseChartOptions() {
    const colors = chartColors();
    return {
        chart: {
            fontFamily: 'Nunito, system-ui, sans-serif',
            foreColor: colors.text,
            toolbar: { show: false },
            zoom: { enabled: false },
            animations: { speed: 450 },
            background: 'transparent',
        },
        grid: {
            borderColor: colors.grid,
            strokeDashArray: 4,
            padding: { left: 10, right: 10, top: 0, bottom: 0 },
        },
        dataLabels: { enabled: false },
        tooltip: {
            theme: themeMode(),
        },
        legend: {
            labels: { colors: colors.text },
            markers: { size: 6 },
        },
        noData: {
            text: 'No data available',
            style: { color: colors.text },
        },
    };
}

export function createChart(element, options, charts) {
    if (!element) return null;
    const chart = new ApexCharts(element, options);
    chart.render();
    if (charts) charts.push(chart);
    return chart;
}

export function destroyCharts(charts) {
    charts.forEach((chart) => {
        try {
            chart.destroy();
        } catch {
            // Chart may already be removed by a page transition.
        }
    });
    charts.length = 0;
}

/**
 * Runs a callback whenever the Bootstrap colour mode changes, and cleans up
 * the observer when the page unloads.
 */
export function onThemeChange(callback) {
    let frame = null;
    const observer = new MutationObserver(() => {
        window.cancelAnimationFrame(frame);
        frame = window.requestAnimationFrame(callback);
    });

    observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-bs-theme'],
    });

    window.addEventListener('beforeunload', () => observer.disconnect(), { once: true });
    return () => observer.disconnect();
}
