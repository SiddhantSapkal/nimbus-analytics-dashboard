import { getTransactions, updateTransactionStatus } from '../services/api.js';
import { showToast } from '../components/toast.js';
import {
    debounce,
    downloadCsv,
    escapeHtml,
    formatCurrency,
    formatDateShort,
    formatNumber,
    initials,
    planClass,
} from '../utils/format.js';

const PER_PAGE = 10;

const state = {
    search: '',
    status: '',
    plan: '',
    page: 1,
};

let transactions = [];
let filtered = [];

function renderStats() {
    const totals = { paid: { value: 0, count: 0 }, pending: { value: 0, count: 0 }, failed: { value: 0, count: 0 }, refunded: { value: 0, count: 0 } };

    transactions.forEach((transaction) => {
        const bucket = totals[transaction.status] || totals.pending;
        bucket.value += Number(transaction.amount) || 0;
        bucket.count += 1;
    });

    document.getElementById('stat-paid').textContent = formatCurrency(totals.paid.value);
    document.getElementById('stat-paid-count').textContent = formatNumber(totals.paid.count);
    document.getElementById('stat-pending').textContent = formatCurrency(totals.pending.value);
    document.getElementById('stat-failed').textContent = formatCurrency(totals.failed.value);
    document.getElementById('stat-refunded').textContent = formatCurrency(totals.refunded.value);
}

function applyFilters() {
    const search = state.search.trim().toLowerCase();

    filtered = transactions.filter((transaction) => {
        const matchesSearch = !search || [
            transaction.id,
            transaction.customerName,
            transaction.company,
            transaction.method,
        ].some((value) => String(value || '').toLowerCase().includes(search));

        const matchesStatus = !state.status || transaction.status === state.status;
        const matchesPlan = !state.plan || transaction.plan === state.plan;

        return matchesSearch && matchesStatus && matchesPlan;
    });

    const pages = Math.max(Math.ceil(filtered.length / PER_PAGE), 1);
    state.page = Math.min(state.page, pages);

    renderTable();
    renderPagination(pages);
}

function renderTable() {
    const body = document.getElementById('transactions-body');
    const start = (state.page - 1) * PER_PAGE;
    const rows = filtered.slice(start, start + PER_PAGE);

    document.getElementById('transaction-count').textContent = filtered.length === transactions.length
        ? `${formatNumber(transactions.length)} transactions`
        : `${formatNumber(filtered.length)} of ${formatNumber(transactions.length)} transactions`;

    if (!rows.length) {
        body.innerHTML = `
            <tr>
                <td colspan="8">
                    <div class="empty-state">
                        <div class="empty-icon"><i class="bi bi-receipt-cutoff"></i></div>
                        <h5>No transactions match those filters</h5>
                        <p>Try a different search term or reset the status and plan filters.</p>
                        <button class="btn btn-soft mt-3" type="button" id="clear-transaction-filters">Clear filters</button>
                    </div>
                </td>
            </tr>
        `;
        document.getElementById('clear-transaction-filters')?.addEventListener('click', clearFilters);
        document.getElementById('transaction-range').textContent = 'No results';
        return;
    }

    body.innerHTML = rows.map((transaction) => {
        const action = transaction.status === 'pending' || transaction.status === 'failed'
            ? `<button class="btn-icon" type="button" data-action="mark-paid" data-id="${escapeHtml(transaction.id)}"
                    title="Mark as paid" aria-label="Mark ${escapeHtml(transaction.id)} as paid">
                    <i class="bi bi-check2-circle"></i>
               </button>`
            : `<a class="btn-icon" href="customers.html?q=${encodeURIComponent(transaction.customerName)}"
                    title="View customer" aria-label="View ${escapeHtml(transaction.customerName)}">
                    <i class="bi bi-arrow-up-right"></i>
               </a>`;

        return `
            <tr>
                <td><span class="font-bold">${escapeHtml(transaction.id)}</span></td>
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
                <td><span class="date-cell">${escapeHtml(transaction.method)}</span></td>
                <td><span class="date-cell">${escapeHtml(formatDateShort(transaction.date))}</span></td>
                <td class="text-end"><span class="amount">${formatCurrency(transaction.amount, true)}</span></td>
                <td><span class="status-badge ${escapeHtml(transaction.status)}">${escapeHtml(transaction.status)}</span></td>
                <td class="text-end"><div class="table-actions justify-content-end">${action}</div></td>
            </tr>
        `;
    }).join('');

    document.getElementById('transaction-range').textContent =
        `Showing ${start + 1}–${Math.min(start + PER_PAGE, filtered.length)} of ${formatNumber(filtered.length)}`;
}

function renderPagination(pages) {
    const list = document.getElementById('transaction-pagination');
    if (pages <= 1) {
        list.innerHTML = '';
        return;
    }

    const pageButton = (page, label = page, disabled = false, active = false) => `
        <li class="page-item ${disabled ? 'disabled' : ''} ${active ? 'active' : ''}">
            <button class="page-link" type="button" data-page="${page}" ${disabled ? 'disabled' : ''}
                aria-label="${active ? `Page ${page}, current` : `Go to page ${page}`}">${label}</button>
        </li>
    `;

    list.innerHTML = [
        pageButton(state.page - 1, '<i class="bi bi-chevron-left"></i>', state.page === 1),
        ...Array.from({ length: pages }, (_, index) => pageButton(index + 1, index + 1, false, index + 1 === state.page)),
        pageButton(state.page + 1, '<i class="bi bi-chevron-right"></i>', state.page === pages),
    ].join('');
}

function clearFilters() {
    state.search = '';
    state.status = '';
    state.plan = '';
    state.page = 1;
    document.getElementById('transaction-search').value = '';
    document.getElementById('transaction-status').value = '';
    document.getElementById('transaction-plan').value = '';
    applyFilters();
}

function bindFilters() {
    const onSearch = debounce((value) => {
        state.search = value;
        state.page = 1;
        applyFilters();
    }, 220);

    document.getElementById('transaction-search').addEventListener('input', (event) => onSearch(event.target.value));
    document.getElementById('transaction-status').addEventListener('change', (event) => {
        state.status = event.target.value;
        state.page = 1;
        applyFilters();
    });
    document.getElementById('transaction-plan').addEventListener('change', (event) => {
        state.plan = event.target.value;
        state.page = 1;
        applyFilters();
    });
}

function bindTable() {
    document.getElementById('transactions-body').addEventListener('click', async (event) => {
        const button = event.target.closest('[data-action="mark-paid"]');
        if (!button) return;

        const id = button.dataset.id;
        button.disabled = true;
        button.innerHTML = '<span class="spinner-border spinner-border-sm"></span>';

        try {
            await updateTransactionStatus(id, 'paid');
            const transaction = transactions.find((item) => item.id === id);
            if (transaction) transaction.status = 'paid';
            renderStats();
            applyFilters();
            showToast(`${id} was marked as paid.`);
        } catch (error) {
            console.error(error);
            button.disabled = false;
            button.innerHTML = '<i class="bi bi-check2-circle"></i>';
            showToast('Could not update this transaction.', 'danger');
        }
    });

    document.getElementById('transaction-pagination').addEventListener('click', (event) => {
        const button = event.target.closest('[data-page]');
        if (!button || button.closest('.disabled')) return;
        state.page = Number(button.dataset.page);
        renderTable();
        renderPagination(Math.max(Math.ceil(filtered.length / PER_PAGE), 1));
    });
}

function bindExport() {
    document.getElementById('export-transactions').addEventListener('click', () => {
        if (!filtered.length) {
            showToast('There are no transactions to export.', 'warning');
            return;
        }

        downloadCsv('nimbus-transactions.csv', [
            ['Invoice', 'Customer', 'Company', 'Plan', 'Method', 'Date', 'Amount (USD)', 'Status'],
            ...filtered.map((transaction) => [
                transaction.id,
                transaction.customerName,
                transaction.company,
                transaction.plan,
                transaction.method,
                transaction.date,
                transaction.amount,
                transaction.status,
            ]),
        ]);
        showToast(`Exported ${filtered.length} transactions.`);
    });
}

async function init() {
    const query = new URLSearchParams(window.location.search).get('q');
    if (query) {
        state.search = query;
        document.getElementById('transaction-search').value = query;
    }

    bindFilters();
    bindTable();
    bindExport();

    try {
        transactions = await getTransactions();
        renderStats();
        applyFilters();
    } catch (error) {
        console.error(error);
        document.getElementById('transactions-body').innerHTML = `
            <tr>
                <td colspan="8">
                    <div class="empty-state">
                        <div class="empty-icon"><i class="bi bi-cloud-slash"></i></div>
                        <h5>Transactions could not be loaded</h5>
                        <p>Start the local server with <code>npm run dev</code>, then refresh this page.</p>
                    </div>
                </td>
            </tr>
        `;
        document.getElementById('transaction-count').textContent = 'Unavailable';
        document.getElementById('transaction-range').textContent = 'No data';
        showToast('Could not load transactions.', 'danger');
    }
}

init();
