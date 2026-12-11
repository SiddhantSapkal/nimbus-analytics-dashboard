import { getInsights } from '../services/api.js';
import { COLORS, baseChartOptions, createChart, destroyCharts, onThemeChange, themeMode } from '../components/charts.js';
import { showToast } from '../components/toast.js';
import {
    escapeHtml,
    formatCompactCurrency,
    formatCurrency,
    formatNumber,
    formatPercent,
} from '../utils/format.js';

let insights = null;
const charts = [];

function renderSummary() {
    const movement = insights.mrrMovement;
    const netNew = movement.endingMrr - movement.startingMrr;
    const churn = movement.values
        .filter((value) => value < 0)
        .reduce((sum, value) => sum + value, 0) * 1000;

    document.getElementById('insight-starting').textContent = formatCompactCurrency(movement.startingMrr);
    document.getElementById('insight-net').textContent = `+${formatCompactCurrency(netNew)}`;
    document.getElementById('insight-churn').textContent = `−${formatCompactCurrency(Math.abs(churn))}`;
    document.getElementById('insight-nps').textContent = formatNumber(insights.nps.score);
    document.getElementById('insight-nps-sub').innerHTML =
        `<i class="bi bi-people"></i> ${formatNumber(insights.nps.responses)} responses`;
}

function renderMrrMovement() {
    const base = baseChartOptions();
    const data = insights.mrrMovement;

    createChart(document.getElementById('mrr-movement-chart'), {
        ...base,
        chart: { ...base.chart, type: 'bar', height: 270 },
        series: [{ name: 'MRR change', data: data.values }],
        colors: data.values.map((value) => (value >= 0 ? COLORS.teal : COLORS.red)),
        plotOptions: {
            bar: {
                distributed: true,
                columnWidth: '44%',
                borderRadius: 7,
                borderRadiusApplication: 'end',
            },
        },
        dataLabels: { enabled: false },
        xaxis: {
            categories: data.labels,
            axisBorder: { show: false },
            axisTicks: { show: false },
            labels: { style: { colors: baseChartOptions().legend.labels.colors, fontSize: '11px' } },
        },
        yaxis: {
            labels: {
                formatter: (value) => `${value > 0 ? '+' : ''}$${Number(value).toFixed(1)}k`,
                style: { colors: baseChartOptions().legend.labels.colors, fontSize: '11px' },
            },
        },
        grid: { ...base.grid, padding: { left: 12, right: 12 } },
        tooltip: {
            ...base.tooltip,
            y: {
                formatter: (value) => `${value >= 0 ? '+' : '−'}$${Math.abs(value).toFixed(1)}k`,
            },
        },
        legend: { show: false },
    }, charts);
}

function renderNps() {
    const base = baseChartOptions();
    const nps = insights.nps;

    createChart(document.getElementById('nps-chart'), {
        ...base,
        chart: { ...base.chart, type: 'radialBar', height: 165 },
        series: [nps.score],
        colors: [COLORS.teal],
        plotOptions: {
            radialBar: {
                hollow: { size: '66%' },
                track: { background: base.grid.borderColor, strokeWidth: '100%' },
                dataLabels: {
                    name: {
                        show: true,
                        fontSize: '10px',
                        fontWeight: 700,
                        color: baseChartOptions().legend.labels.colors,
                        offsetY: 24,
                    },
                    value: {
                        show: true,
                        fontSize: '24px',
                        fontWeight: 800,
                        color: themeMode() === 'dark' ? '#e6ebf5' : '#172033',
                        offsetY: -2,
                    },
                },
            },
        },
        fill: {
            type: 'gradient',
            gradient: { shade: 'dark', type: 'horizontal', gradientToColors: ['#5eead4'], stops: [0, 100] },
        },
        stroke: { lineCap: 'round' },
        labels: ['NPS'],
        tooltip: { enabled: false },
    }, charts);

    document.getElementById('nps-score').textContent = nps.score;
    document.getElementById('nps-responses').textContent = `${formatNumber(nps.responses)} responses`;

    const rows = [
        { label: 'Promoters', value: nps.promoters, color: COLORS.teal },
        { label: 'Passives', value: nps.passives, color: COLORS.amber },
        { label: 'Detractors', value: nps.detractors, color: COLORS.red },
    ];

    document.getElementById('nps-bars').innerHTML = rows.map((row) => `
        <div class="nps-row">
            <span>${escapeHtml(row.label)}</span>
            <div class="progress" role="progressbar" aria-label="${escapeHtml(row.label)}"
                aria-valuenow="${row.value}" aria-valuemin="0" aria-valuemax="100">
                <div class="progress-bar" style="width:${row.value}%;background:${row.color}"></div>
            </div>
            <strong>${formatPercent(row.value, 0)}</strong>
        </div>
    `).join('');
}

function renderCohorts() {
    const head = document.getElementById('cohort-head');
    const body = document.getElementById('cohort-body');

    head.innerHTML = `
        <tr>
            <th>Cohort</th>
            <th class="text-center">Customers</th>
            ${insights.retentionLabels.map((label) => `<th>${escapeHtml(label)}</th>`).join('')}
        </tr>
    `;

    body.innerHTML = insights.cohorts.map((cohort) => `
        <tr>
            <td><span class="font-bold">${escapeHtml(cohort.cohort)}</span></td>
            <td class="text-center text-muted">${formatNumber(cohort.size)}</td>
            ${cohort.retention.map((value) => {
                const alpha = 0.1 + (value / 100) * 0.78;
                const text = value >= 72 ? '#ffffff' : (themeMode() === 'dark' ? '#5eead4' : '#0f766e');
                return `<td><span class="cohort-cell" style="background:rgba(20,184,166,${alpha.toFixed(2)});color:${text};">${value}%</span></td>`;
            }).join('')}
        </tr>
    `).join('');
}

function renderRegions() {
    const maxShare = Math.max(...insights.regions.map((region) => region.share));
    document.getElementById('region-list').innerHTML = insights.regions.map((region) => `
        <div class="region-item">
            <div class="region-top">
                <span>${escapeHtml(region.name)}</span>
                <strong>${formatCompactCurrency(region.revenue)} · ${formatPercent(region.share)}</strong>
            </div>
            <div class="region-track">
                <div class="region-fill" style="width:${(region.share / maxShare) * 100}%;background:${region.color}"></div>
            </div>
        </div>
    `).join('');
}

function renderRevenueByPlan() {
    const base = baseChartOptions();
    const data = insights.revenueByPlan;
    const palette = [COLORS.amber, COLORS.teal, COLORS.primary, COLORS.slate];

    createChart(document.getElementById('revenue-plan-chart'), {
        ...base,
        chart: { ...base.chart, type: 'bar', height: 300, stacked: true },
        series: data.series.map((series) => ({ name: series.name, data: series.data })),
        colors: palette,
        plotOptions: {
            bar: {
                columnWidth: '48%',
                borderRadius: 4,
                borderRadiusApplication: 'end',
            },
        },
        xaxis: {
            categories: data.labels,
            axisBorder: { show: false },
            axisTicks: { show: false },
            labels: { style: { colors: baseChartOptions().legend.labels.colors, fontSize: '11px' } },
        },
        yaxis: {
            labels: {
                formatter: (value) => formatCompactCurrency(value),
                style: { colors: baseChartOptions().legend.labels.colors, fontSize: '11px' },
            },
        },
        grid: { ...base.grid, padding: { left: 8, right: 8 } },
        legend: { show: true, position: 'bottom', horizontalAlign: 'left', fontSize: '11px' },
        tooltip: { ...base.tooltip, y: { formatter: (value) => formatCurrency(value) } },
    }, charts);
}

function renderFeatures() {
    document.getElementById('feature-list').innerHTML = insights.featureAdoption.map((feature) => `
        <div class="feature-item">
            <div class="feature-top">
                <span>${escapeHtml(feature.name)}</span>
                <strong>${formatPercent(feature.value, 0)}</strong>
            </div>
            <div class="progress" role="progressbar" aria-label="${escapeHtml(feature.name)} adoption"
                aria-valuenow="${feature.value}" aria-valuemin="0" aria-valuemax="100">
                <div class="progress-bar" style="width:${feature.value}%"></div>
            </div>
        </div>
    `).join('');
}

function renderCharts() {
    destroyCharts(charts);
    if (!insights) return;
    renderMrrMovement();
    renderNps();
    renderRevenueByPlan();
}

function bindPrint() {
    document.getElementById('print-insights').addEventListener('click', () => {
        window.print();
    });
}

async function init() {
    bindPrint();

    try {
        insights = await getInsights();
        renderSummary();
        renderMrrMovement();
        renderNps();
        renderCohorts();
        renderRegions();
        renderRevenueByPlan();
        renderFeatures();
    } catch (error) {
        console.error(error);
        showToast('Could not load insights data.', 'danger');
        document.querySelectorAll('.chart-box').forEach((element) => {
            element.innerHTML = '<div class="empty-state"><div class="empty-icon"><i class="bi bi-cloud-slash"></i></div><h5>Data unavailable</h5><p>Run <code>npm run dev</code> and refresh.</p></div>';
        });
    }

    onThemeChange(() => {
        renderCharts();
        renderCohorts();
    });
}

init();
