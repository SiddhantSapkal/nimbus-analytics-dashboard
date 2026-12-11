import { addCustomer, getCustomers } from '../services/api.js';
import { showToast } from '../components/toast.js';
import {
    debounce,
    downloadCsv,
    escapeHtml,
    formatCurrency,
    formatDate,
    formatNumber,
    initials,
    planClass,
} from '../utils/format.js';

const PER_PAGE = 8;

const state = {
    search: '',
    plan: '',
    status: '',
    sort: 'joined-desc',
    page: 1,
};

let customers = [];
let filtered = [];

function renderStats() {
    const total = customers.length;
    const active = customers.filter((customer) => customer.status === 'active');
    const activeMrr = active.reduce((sum, customer) => sum + Number(customer.mrr || 0), 0);
    const average = active.length ? activeMrr / active.length : 0;
    const risk = customers.filter((customer) => customer.status === 'overdue' || customer.health === 'at-risk').length;

    document.getElementById('stat-total').textContent = formatNumber(total);
    document.getElementById('stat-mrr').textContent = formatCurrency(activeMrr);
    document.getElementById('stat-avg').textContent = formatCurrency(average);
    document.getElementById('stat-risk').textContent = formatNumber(risk);
}

function applyFilters() {
    const search = state.search.trim().toLowerCase();

    filtered = customers.filter((customer) => {
        const matchesSearch = !search || [
            customer.name,
            customer.company,
            customer.email,
            customer.id,
        ].some((value) => String(value || '').toLowerCase().includes(search));

        const matchesPlan = !state.plan || customer.plan === state.plan;
        const matchesStatus = !state.status || customer.status === state.status;

        return matchesSearch && matchesPlan && matchesStatus;
    });

    const sorters = {
        'joined-desc': (a, b) => String(b.joined).localeCompare(String(a.joined)),
        'mrr-desc': (a, b) => Number(b.mrr) - Number(a.mrr),
        'name-asc': (a, b) => String(a.name).localeCompare(String(b.name)),
        'company-asc': (a, b) => String(a.company).localeCompare(String(b.company)),
    };
    filtered.sort(sorters[state.sort] || sorters['joined-desc']);

    const pages = Math.max(Math.ceil(filtered.length / PER_PAGE), 1);
    state.page = Math.min(state.page, pages);

    renderTable();
    renderPagination(pages);
}

function renderTable() {
    const body = document.getElementById('customers-body');
    const start = (state.page - 1) * PER_PAGE;
    const rows = filtered.slice(start, start + PER_PAGE);

    document.getElementById('customer-count').textContent = filtered.length === customers.length
        ? `${formatNumber(customers.length)} customers`
        : `${formatNumber(filtered.length)} of ${formatNumber(customers.length)} customers`;

    if (!rows.length) {
        body.innerHTML = `
            <tr>
                <td colspan="7">
                    <div class="empty-state">
                        <div class="empty-icon"><i class="bi bi-search"></i></div>
                        <h5>No customers match those filters</h5>
                        <p>Try a different search term or clear the plan and status filters.</p>
                        <button class="btn btn-soft mt-3" type="button" id="clear-filters">Clear filters</button>
                    </div>
                </td>
            </tr>
        `;
        document.getElementById('clear-filters')?.addEventListener('click', clearFilters);
        document.getElementById('customer-range').textContent = 'No results';
        return;
    }

    body.innerHTML = rows.map((customer) => `
        <tr class="cursor-pointer" data-customer-id="${escapeHtml(customer.id)}">
            <td>
                <div class="customer-cell">
                    <span class="avatar-sm">${escapeHtml(initials(customer.name))}</span>
                    <span>
                        <span class="cell-name">${escapeHtml(customer.name)}</span>
                        <span class="cell-sub">${escapeHtml(customer.email)}</span>
                    </span>
                </div>
            </td>
            <td>
                <span class="font-bold">${escapeHtml(customer.company)}</span>
                <span class="d-block text-muted" style="font-size:.7rem;">${escapeHtml(customer.location || '—')}</span>
            </td>
            <td><span class="plan-pill ${planClass(customer.plan)}">${escapeHtml(customer.plan)}</span></td>
            <td class="text-end"><span class="amount">${formatCurrency(customer.mrr)}</span></td>
            <td><span class="status-badge ${escapeHtml(customer.status)}">${escapeHtml(customer.status)}</span></td>
            <td><span class="date-cell">${escapeHtml(formatDate(customer.joined, { year: undefined }))}</span></td>
            <td class="text-end">
                <button class="btn-icon" type="button" data-customer-id="${escapeHtml(customer.id)}"
                    aria-label="View ${escapeHtml(customer.name)}">
                    <i class="bi bi-arrow-up-right"></i>
                </button>
            </td>
        </tr>
    `).join('');

    document.getElementById('customer-range').textContent =
        `Showing ${start + 1}–${Math.min(start + PER_PAGE, filtered.length)} of ${formatNumber(filtered.length)}`;
}

function renderPagination(pages) {
    const list = document.getElementById('customer-pagination');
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

function openDrawer(customer) {
    const drawer = document.getElementById('drawer-content');
    const statusClass = escapeHtml(customer.status);

    drawer.innerHTML = `
        <div class="drawer-profile">
            <span class="drawer-avatar">${escapeHtml(initials(customer.name))}</span>
            <div>
                <h5>${escapeHtml(customer.name)}</h5>
                <p>${escapeHtml(customer.company)} · ${escapeHtml(customer.id)}</p>
                <span class="status-badge ${statusClass}">${escapeHtml(customer.status)}</span>
            </div>
        </div>
        <div class="detail-grid">
            <div class="detail-item">
                <span>Monthly revenue</span>
                <strong>${formatCurrency(customer.mrr)}</strong>
            </div>
            <div class="detail-item">
                <span>Plan</span>
                <strong>${escapeHtml(customer.plan)}</strong>
            </div>
            <div class="detail-item">
                <span>Seats</span>
                <strong>${formatNumber(customer.seats)}</strong>
            </div>
            <div class="detail-item">
                <span>Customer since</span>
                <strong>${escapeHtml(formatDate(customer.joined))}</strong>
            </div>
            <div class="detail-item">
                <span>Account owner</span>
                <strong>${escapeHtml(customer.owner)}</strong>
            </div>
            <div class="detail-item">
                <span>Health</span>
                <strong class="text-capitalize">${escapeHtml(customer.health)}</strong>
            </div>
        </div>
        <div class="divider-y"></div>
        <h6 class="font-bold mb-3" style="font-size:.83rem;">Contact & account</h6>
        <div class="detail-grid">
            <div class="detail-item">
                <span>Email</span>
                <strong style="font-size:.76rem;word-break:break-word;">${escapeHtml(customer.email)}</strong>
            </div>
            <div class="detail-item">
                <span>Location</span>
                <strong>${escapeHtml(customer.location || '—')}</strong>
            </div>
            <div class="detail-item">
                <span>Industry</span>
                <strong>${escapeHtml(customer.industry || '—')}</strong>
            </div>
            <div class="detail-item">
                <span>Billing</span>
                <strong>Monthly · USD</strong>
            </div>
        </div>
        <div class="d-grid gap-2 mt-4">
            <a class="btn btn-primary" href="mailto:${encodeURIComponent(customer.email)}">
                <i class="bi bi-envelope me-2"></i>Email customer
            </a>
            <a class="btn btn-outline-secondary" href="transactions.html?q=${encodeURIComponent(customer.name)}">
                <i class="bi bi-receipt me-2"></i>View transactions
            </a>
        </div>
    `;

    const offcanvas = bootstrap.Offcanvas.getOrCreateInstance(document.getElementById('customerDrawer'));
    offcanvas.show();
}

function clearFilters() {
    state.search = '';
    state.plan = '';
    state.status = '';
    state.page = 1;
    document.getElementById('customer-search').value = '';
    document.getElementById('customer-plan').value = '';
    document.getElementById('customer-status').value = '';
    applyFilters();
}

function bindTable() {
    const body = document.getElementById('customers-body');

    body.addEventListener('click', (event) => {
        const target = event.target.closest('[data-customer-id]');
        if (!target) return;
        const customer = customers.find((item) => item.id === target.dataset.customerId);
        if (customer) openDrawer(customer);
    });

    document.getElementById('customer-pagination').addEventListener('click', (event) => {
        const button = event.target.closest('[data-page]');
        if (!button || button.closest('.disabled')) return;
        state.page = Number(button.dataset.page);
        renderTable();
        const pages = Math.max(Math.ceil(filtered.length / PER_PAGE), 1);
        renderPagination(pages);
        document.querySelector('.table-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
}

function bindFilters() {
    const onSearch = debounce((value) => {
        state.search = value;
        state.page = 1;
        applyFilters();
    }, 220);

    document.getElementById('customer-search').addEventListener('input', (event) => onSearch(event.target.value));
    document.getElementById('customer-plan').addEventListener('change', (event) => {
        state.plan = event.target.value;
        state.page = 1;
        applyFilters();
    });
    document.getElementById('customer-status').addEventListener('change', (event) => {
        state.status = event.target.value;
        state.page = 1;
        applyFilters();
    });
    document.getElementById('customer-sort').addEventListener('change', (event) => {
        state.sort = event.target.value;
        state.page = 1;
        applyFilters();
    });
}

function bindExport() {
    document.getElementById('export-customers').addEventListener('click', () => {
        if (!filtered.length) {
            showToast('There are no customers to export.', 'warning');
            return;
        }

        downloadCsv('nimbus-customers.csv', [
            ['Customer ID', 'Name', 'Email', 'Company', 'Plan', 'MRR (USD)', 'Status', 'Joined', 'Location', 'Seats', 'Owner'],
            ...filtered.map((customer) => [
                customer.id,
                customer.name,
                customer.email,
                customer.company,
                customer.plan,
                customer.mrr,
                customer.status,
                customer.joined,
                customer.location,
                customer.seats,
                customer.owner,
            ]),
        ]);
        showToast(`Exported ${filtered.length} customers.`);
    });
}

function bindAddCustomer() {
    const form = document.getElementById('add-customer-form');
    const errorBox = document.getElementById('form-error');
    const modalElement = document.getElementById('addCustomerModal');

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        errorBox.classList.add('d-none');

        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            return;
        }

        const submit = document.getElementById('save-customer');
        submit.disabled = true;
        submit.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Creating…';

        const data = new FormData(form);
        try {
            const created = await addCustomer({
                name: data.get('name').trim(),
                email: data.get('email').trim(),
                company: data.get('company').trim(),
                location: data.get('location').trim() || '—',
                plan: data.get('plan'),
                mrr: Number(data.get('mrr')),
                seats: Number(data.get('seats')) || 1,
                status: data.get('status'),
                owner: data.get('owner'),
                industry: data.get('industry').trim() || '—',
            });

            customers.unshift(created);
            state.search = '';
            state.plan = '';
            state.status = '';
            state.sort = 'joined-desc';
            state.page = 1;
            document.getElementById('customer-search').value = '';
            document.getElementById('customer-plan').value = '';
            document.getElementById('customer-status').value = '';
            document.getElementById('customer-sort').value = 'joined-desc';

            renderStats();
            applyFilters();

            form.reset();
            form.classList.remove('was-validated');
            document.getElementById('new-plan').value = 'Growth';
            document.getElementById('new-mrr').value = '890';
            document.getElementById('new-seats').value = '10';

            bootstrap.Modal.getInstance(modalElement)?.hide();
            showToast(`${created.name} was added to the workspace.`);
        } catch (error) {
            console.error(error);
            errorBox.querySelector('.alert').textContent = 'Could not create the customer. Please try again.';
            errorBox.classList.remove('d-none');
        } finally {
            submit.disabled = false;
            submit.innerHTML = '<i class="bi bi-plus-lg me-1"></i>Create customer';
        }
    });
}

async function init() {
    const query = new URLSearchParams(window.location.search).get('q');
    if (query) {
        state.search = query;
        document.getElementById('customer-search').value = query;
    }

    bindFilters();
    bindTable();
    bindExport();
    bindAddCustomer();

    try {
        customers = await getCustomers();
        renderStats();
        applyFilters();
    } catch (error) {
        console.error(error);
        document.getElementById('customers-body').innerHTML = `
            <tr>
                <td colspan="7">
                    <div class="empty-state">
                        <div class="empty-icon"><i class="bi bi-cloud-slash"></i></div>
                        <h5>Customers could not be loaded</h5>
                        <p>Start the local server with <code>npm run dev</code>, then refresh this page.</p>
                    </div>
                </td>
            </tr>
        `;
        document.getElementById('customer-count').textContent = 'Unavailable';
        document.getElementById('customer-range').textContent = 'No data';
        showToast('Could not load customers.', 'danger');
    }
}

init();
