import { getDashboard } from '../services/api.js';
import { COLORS, baseChartOptions, createChart, destroyCharts, onThemeChange } from '../components/charts.js';
import { showToast } from '../components/toast.js';
import {
    downloadCsv,
    escapeHtml,
    formatCompactCurrency,
    formatCurrency,
    formatDateShort,
    formatNumber,
    formatPercent,
    initials,
    planClass,
} from '../utils/format.js';

const KPI_ICONS = {
    mrr: 'bi-cash-stack',
    customers: 'bi-people',
    nrr: 'bi-arrow-repeat',
    churn: 'bi-person-dash',
};

const KPI_TONES = {
    mrr: '',
    customers: 'teal',
    nrr: 'amber',
    churn: 'pink',
};

const KPI_COLORS = {
    mrr: COLORS.primary,
    customers: COLORS.teal,
    nrr: COLORS.amber,
    churn: COLORS.pink,
};

let dashboard = null;
let revenueChart = null;
let range = 12;
const charts = [];

function formatMetric(value, format) {
    if (format === 'currency') return formatCurrency(value);
    if (format === 'percent') return formatPercent(value);
    return formatNumber(value);
}

function renderSummary(items) {
    const grid = document.getElementById('kpi-grid');
    if (!grid) return;

    grid.setAttribute('aria-busy', 'false');
    grid.innerHTML = items.map((item) => {
        const negative = item.sentiment === 'negative';
        const direction = item.change < 0 ? 'down' : 'up';
        return `
            <article class="kpi-card">
                <div class="kpi-top">
                    <span class="kpi-icon ${KPI_TONES[item.id] || ''}">
                        <i class="bi ${KPI_ICONS[item.id] || 'bi-activity'}"></i>
                    </span>
                    <span class="kpi-change ${negative ? 'negative' : ''}">
                        <i class="bi bi-arrow-${direction}-right"></i>
                        ${formatPercent(Math.abs(item.change))}
                    </span>
                </div>
                <p class="kpi-label">${escapeHtml(item.label)}</p>
                <p class="kpi-value">${formatMetric(item.value, item.format)}</p>
                <div class="kpi-foot">
                    <span>${escapeHtml(item.hint)}</span>
                    <div class="sparkline" id="spark-${escapeHtml(item.id)}" aria-hidden="true"></div>
                </div>
            </article>
        `;
    }).join('');

    items.forEach((item) => {
        createChart(document.getElementById(`spark-${item.id}`), {
            chart: {
                type: 'area',
                sparkline: { enabled: true },
                animations: { speed: 500 },
                fontFamily: 'Nunito, system-ui, sans-serif',
            },
            series: [{ name: item.label, data: item.spark }],
            stroke: { curve: 'smooth', width: 2.2 },
            colors: [KPI_COLORS[item.id] || COLORS.primary],
            fill: {
                type: 'gradient',
                gradient: { shadeIntensity: 0, opacityFrom: 0.42, opacityTo: 0.02, stops: [0, 100] },
            },
            tooltip: { enabled: false },
            dataLabels: { enabled: false },
        }, charts);
    });
}

function renderRevenueChart() {
    const source = dashboard.revenue;
    const labels = source.labels.slice(-range);
    const current = source.current.slice(-range);
    const previous = source.previous.slice(-range);
    const base = baseChartOptions();
    const colors = baseChartOptions().grid.borderColor;

    document.getElementById('revenue-total').textContent = formatCurrency(source.total);
    document.getElementById('revenue-change').textContent = formatPercent(source.change);

    if (revenueChart) {
        revenueChart.destroy();
        const index = charts.indexOf(revenueChart);
        if (index >= 0) charts.splice(index, 1);
    }

    revenueChart = createChart(document.getElementById('revenue-chart'), {
        ...base,
        chart: {
            ...base.chart,
            type: 'area',
            height: 278,
            dropShadow: { enabled: false },
        },
        series: [
            { name: 'This year', data: current },
            { name: 'Previous year', data: previous },
        ],
        colors: [COLORS.primary, COLORS.slate],
        stroke: { curve: 'smooth', width: [3, 2], dashArray: [0, 5] },
        fill: {
            type: 'gradient',
            gradient: {
                shadeIntensity: 0,
                opacityFrom: 0.38,
                opacityTo: 0.02,
                stops: [0, 92, 100],
            },
        },
        markers: { size: 0, hover: { size: 5 } },
        xaxis: {
            categories: labels,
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
        grid: {
            borderColor: colors,
            strokeDashArray: 4,
            padding: { left: 8, right: 8 },
        },
        tooltip: {
            ...base.tooltip,
            shared: true,
            intersect: false,
            y: { formatter: (value) => formatCurrency(value) },
        },
        legend: { show: false },
    }, charts);
}

function renderPlanMix(plans) {
    const total = plans.reduce((sum, plan) => sum + plan.value, 0);
    const base = baseChartOptions();

    createChart(document.getElementById('plan-mix-chart'), {
        ...base,
        chart: { ...base.chart, type: 'donut', height: 220 },
        series: plans.map((plan) => plan.value),
        labels: plans.map((plan) => plan.name),
        colors: plans.map((plan) => plan.color),
        stroke: { width: 0 },
        dataLabels: { enabled: false },
        legend: { show: false },
        plotOptions: {
            pie: {
                donut: {
                    size: '74%',
                    labels: {
                        show: true,
                        total: {
                            show: true,
                            label: 'Active',
                            color: baseChartOptions().legend.labels.colors,
                            fontSize: '11px',
                            fontWeight: 700,
                            formatter: () => formatNumber(total),
                        },
                        value: {
                            color: baseChartOptions().chart.foreColor,
                            fontSize: '20px',
                            fontWeight: 800,
                        },
                    },
                },
            },
        },
        tooltip: {
            ...base.tooltip,
            y: { formatter: (value) => `${formatNumber(value)} customers` },
        },
    }, charts);

    const legend = document.getElementById('plan-legend');
    legend.innerHTML = plans.map((plan) => `
        <span class="legend-item">
            <span class="dot" style="background:${escapeHtml(plan.color)}"></span>
            ${escapeHtml(plan.name)} <strong>${formatNumber(plan.value)}</strong>
            <span class="text-muted">(${formatPercent((plan.value / total) * 100, 0)})</span>
        </span>
    `).join('');
}

function renderRecentTransactions(transactions) {
    const body = document.getElementById('recent-transactions');
    if (!transactions.length) {
        body.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">No transactions yet.</td></tr>';
        return;
    }

    body.innerHTML = transactions.map((transaction) => `
        <tr>
            <td>
                <div class="customer-cell">
                    <span class="avatar-sm">${escapeHtml(initials(transaction.customerName))}</span>
                    <span>
                        <span class="cell-name">${escapeHtml(transaction.customerName)}</span>
                        <span class="cell-sub">${escapeHtml(transaction.company)}</span>
                    </span>
                </div>
            </td>
            <td><span class="plan-pill ${planClass(transaction.plan)}">${escapeHtml(transaction.plan)}</span></td>
            <td><span class="date-cell">${escapeHtml(formatDateShort(transaction.date))}</span></td>
            <td class="text-end"><span class="amount">${formatCurrency(transaction.amount, true)}</span></td>
            <td><span class="status-badge ${escapeHtml(transaction.status)}">${escapeHtml(transaction.status)}</span></td>
        </tr>
    `).join('');
}

function renderActivity(activity) {
    document.getElementById('activity-list').innerHTML = activity.map((item) => `
        <li>
            <span class="activity-icon ${escapeHtml(item.tone)}"><i class="bi bi-${escapeHtml(item.icon)}"></i></span>
            <div class="activity-copy">
                <strong>${escapeHtml(item.title)}</strong>
                <span>${escapeHtml(item.detail)}</span>
                <time>${escapeHtml(item.time)}</time>
            </div>
        </li>
    `).join('');
}

function renderChannels(channels) {
    document.getElementById('channels-list').innerHTML = channels.map((channel) => `
        <div class="channel-item">
            <div class="channel-top">
                <span>${escapeHtml(channel.name)}</span>
                <strong>${formatPercent(channel.share, 0)} · ${formatPercent(channel.conversion)} CVR</strong>
            </div>
            <div class="channel-track">
                <div class="channel-fill" style="width:${Math.min(channel.share, 100)}%;background:${escapeHtml(channel.color)}"></div>
            </div>
        </div>
    `).join('');
}

function renderTopCustomers(customers) {
    document.getElementById('top-customers').innerHTML = customers.map((item, index) => {
        const customer = item.customer || {};
        return `
            <div class="top-customer">
                <span class="rank">${index + 1}</span>
                <span class="avatar-sm">${escapeHtml(initials(customer.name || '?'))}</span>
                <span class="top-customer-copy">
                    <strong>${escapeHtml(customer.company || 'Unknown')}</strong>
                    <span>${escapeHtml(customer.name || '')} · ${escapeHtml(customer.plan || '')}</span>
                </span>
                <span class="top-customer-value">
                    <strong>${formatCompactCurrency(item.revenue)}</strong>
                    <span><i class="bi bi-arrow-up-right"></i> ${formatPercent(item.growth)}</span>
                </span>
            </div>
        `;
    }).join('');
}

function renderGoals(goals) {
    document.getElementById('goals-list').innerHTML = goals.map((goal) => {
        const percent = Math.min((goal.value / goal.target) * 100, 100);
        return `
            <div class="goal-item">
                <div class="goal-top">
                    <span>${escapeHtml(goal.label)}</span>
                    <strong>${formatMetric(goal.value, goal.format)} <span class="text-muted">/ ${formatMetric(goal.target, goal.format)}</span></strong>
                </div>
                <div class="progress" role="progressbar" aria-label="${escapeHtml(goal.label)} progress"
                    aria-valuenow="${percent.toFixed(0)}" aria-valuemin="0" aria-valuemax="100">
                    <div class="progress-bar ${escapeHtml(goal.tone)}" style="width:${percent}%"></div>
                </div>
            </div>
        `;
    }).join('');
}

function renderAllCharts() {
    destroyCharts(charts);
    if (!dashboard) return;
    renderSummary(dashboard.summary);
    renderRevenueChart();
    renderPlanMix(dashboard.planMix);
}

function setRange(nextRange, label) {
    range = Number(nextRange);
    document.querySelectorAll('#revenue-range button').forEach((button) => {
        button.classList.toggle('active', Number(button.dataset.range) === range);
    });
    if (label) {
        const button = document.querySelector('.page-intro .dropdown-toggle');
        if (button) button.innerHTML = `<i class="bi bi-calendar3 me-2"></i>${escapeHtml(label)}`;
    }
    renderRevenueChart();
}

function bindRangeControls() {
    document.querySelectorAll('#revenue-range button').forEach((button) => {
        button.addEventListener('click', () => setRange(button.dataset.range));
    });

    document.querySelectorAll('.page-intro .dropdown-item[data-range]').forEach((button) => {
        button.addEventListener('click', () => setRange(button.dataset.range, button.textContent));
    });
}

function bindExport() {
    const button = document.getElementById('download-dashboard');
    if (!button) return;

    button.addEventListener('click', () => {
        if (!dashboard) return;
        const rows = [
            ['Nimbus Analytics dashboard export'],
            ['Generated', new Date().toISOString()],
            [],
            ['Metric', 'Value'],
            ...dashboard.summary.map((item) => [item.label, item.value]),
            [],
            ['Month', 'This year', 'Previous year'],
            ...dashboard.revenue.labels.map((label, index) => [
                label,
                dashboard.revenue.current[index],
                dashboard.revenue.previous[index],
            ]),
        ];
        downloadCsv('nimbus-dashboard.csv', rows);
        showToast('Dashboard report downloaded.');
    });
}

async function init() {
    bindRangeControls();
    bindExport();

    try {
        dashboard = await getDashboard();
        renderSummary(dashboard.summary);
        renderRevenueChart();
        renderPlanMix(dashboard.planMix);
        renderRecentTransactions(dashboard.recentTransactions);
        renderActivity(dashboard.activity);
        renderChannels(dashboard.channels);
        renderTopCustomers(dashboard.topCustomers);
        renderGoals(dashboard.goals);
    } catch (error) {
        console.error(error);
        const grid = document.getElementById('kpi-grid');
        if (grid) {
            grid.setAttribute('aria-busy', 'false');
            grid.innerHTML = `
                <div class="kpi-card" style="grid-column:1/-1;">
                    <div class="empty-state py-3">
                        <div class="empty-icon"><i class="bi bi-cloud-slash"></i></div>
                        <h5>Dashboard data could not be loaded</h5>
                        <p>Start the local server with <code>npm run dev</code>, then refresh this page.</p>
                    </div>
                </div>
            `;
        }
        showToast('Could not load dashboard data.', 'danger');
    }

    onThemeChange(() => renderAllCharts());
}

init();
