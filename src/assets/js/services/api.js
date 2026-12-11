/**
 * Data access layer.
 *
 * By default the app reads the JSON fixtures in /data.
 * Set `window.NIMBUS_CONFIG.apiBaseUrl` in assets/static/js/config.js to point
 * the same UI at a REST API instead. The expected contracts are documented in
 * README.md.
 *
 * Small mutations (new customers, transaction status changes) are stored in
 * localStorage so the demo remains interactive without a backend.
 */

const CONFIG = window.NIMBUS_CONFIG || {};
const API_BASE = String(CONFIG.apiBaseUrl || '').replace(/\/$/, '');
const STORE_KEY = 'nimbus.demo.overrides.v1';
const NETWORK_DELAY = Number(CONFIG.mockLatency ?? 260);

const ENDPOINTS = {
    dashboard: '/dashboard',
    customers: '/customers',
    transactions: '/transactions',
    insights: '/insights',
};

function readStore() {
    try {
        const parsed = JSON.parse(localStorage.getItem(STORE_KEY));
        return {
            customers: Array.isArray(parsed?.customers) ? parsed.customers : [],
            transactionStatus: parsed?.transactionStatus && typeof parsed.transactionStatus === 'object'
                ? parsed.transactionStatus
                : {},
        };
    } catch {
        return { customers: [], transactionStatus: {} };
    }
}

function writeStore(store) {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
}

function sleep(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function request(path, localFile) {
    const url = API_BASE ? `${API_BASE}${path}` : localFile;
    const response = await fetch(url, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
    });

    if (!response.ok) {
        throw new Error(`Request failed (${response.status}) for ${url}`);
    }

    return response.json();
}

async function localJson(file) {
    await sleep(NETWORK_DELAY);
    return request(null, file);
}

function enrichTransaction(transaction, customersById) {
    const customer = customersById.get(transaction.customerId);
    return {
        ...transaction,
        customerName: customer?.name || transaction.customerName || 'Unknown customer',
        company: customer?.company || transaction.company || '—',
        email: customer?.email || '',
    };
}

function mergeCustomers(seed, overrides) {
    const byId = new Map(seed.map((customer) => [customer.id, customer]));
    overrides.forEach((customer) => byId.set(customer.id, { ...byId.get(customer.id), ...customer }));
    return Array.from(byId.values());
}

function applyStatusOverrides(transactions, overrides) {
    return transactions.map((transaction) => ({
        ...transaction,
        status: overrides[transaction.id] || transaction.status,
    }));
}

async function fetchCustomerData() {
    const store = readStore();

    if (API_BASE) {
        const data = await request(ENDPOINTS.customers);
        return { customers: data.customers || data, store };
    }

    const data = await localJson('data/customers.json');
    return { customers: mergeCustomers(data.customers || [], store.customers), store };
}

export async function getDashboard() {
    if (API_BASE) {
        return request(ENDPOINTS.dashboard);
    }

    const [dashboard, customerData, transactionData] = await Promise.all([
        localJson('data/dashboard.json'),
        localJson('data/customers.json'),
        localJson('data/transactions.json'),
    ]);

    const store = readStore();
    const customers = mergeCustomers(customerData.customers || [], store.customers);
    const customersById = new Map(customers.map((customer) => [customer.id, customer]));
    const transactions = applyStatusOverrides(transactionData.transactions || [], store.transactionStatus);

    return {
        ...dashboard,
        recentTransactions: (dashboard.recentTransactions || [])
            .map((id) => transactions.find((transaction) => transaction.id === id))
            .filter(Boolean)
            .map((transaction) => enrichTransaction(transaction, customersById)),
        topCustomers: (dashboard.topCustomers || []).map((item) => ({
            ...item,
            customer: customersById.get(item.customerId),
        })),
    };
}

export async function getCustomers() {
    const { customers } = await fetchCustomerData();
    return customers;
}

export async function addCustomer(payload) {
    const store = readStore();

    if (API_BASE) {
        const created = await fetch(`${API_BASE}${ENDPOINTS.customers}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(payload),
        }).then((response) => {
            if (!response.ok) throw new Error('Could not create customer');
            return response.json();
        });
        return created.customer || created;
    }

    const maxId = store.customers.reduce((max, customer) => {
        const numeric = Number(String(customer.id).replace(/\D/g, ''));
        return Number.isFinite(numeric) ? Math.max(max, numeric) : max;
    }, 1032);

    const customer = {
        ...payload,
        id: `CUS-${maxId + 1}`,
        joined: payload.joined || new Date().toISOString().slice(0, 10),
        health: payload.health || 'onboarding',
        local: true,
    };

    store.customers.push(customer);
    writeStore(store);
    return customer;
}

export async function getTransactions() {
    if (API_BASE) {
        const data = await request(ENDPOINTS.transactions);
        return data.transactions || data;
    }

    const [transactionData, customerData] = await Promise.all([
        localJson('data/transactions.json'),
        localJson('data/customers.json'),
    ]);

    const store = readStore();
    const customers = mergeCustomers(customerData.customers || [], store.customers);
    const customersById = new Map(customers.map((customer) => [customer.id, customer]));
    const transactions = applyStatusOverrides(transactionData.transactions || [], store.transactionStatus);

    return transactions.map((transaction) => enrichTransaction(transaction, customersById));
}

export async function updateTransactionStatus(id, status) {
    if (API_BASE) {
        const updated = await fetch(`${API_BASE}${ENDPOINTS.transactions}/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ status }),
        }).then((response) => {
            if (!response.ok) throw new Error('Could not update transaction');
            return response.json();
        });
        return updated.transaction || updated;
    }

    const store = readStore();
    store.transactionStatus[id] = status;
    writeStore(store);
    return { id, status };
}

export async function getInsights() {
    if (API_BASE) return request(ENDPOINTS.insights);
    return localJson('data/insights.json');
}

export function resetDemoData() {
    localStorage.removeItem(STORE_KEY);
}

export function getDataMode() {
    return API_BASE ? `API · ${API_BASE}` : 'Local JSON';
}
