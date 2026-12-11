/**
 * Global header behaviour: quick search and keyboard shortcut.
 */
export function initHeader() {
    const form = document.getElementById('global-search-form');
    const input = document.getElementById('global-search-input');

    if (form && input) {
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            const query = input.value.trim();
            window.location.href = query
                ? `customers.html?q=${encodeURIComponent(query)}`
                : 'customers.html';
        });
    }

    document.addEventListener('keydown', (event) => {
        const target = event.target;
        const typing = target instanceof HTMLElement
            && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable);

        if (event.key === '/' && !typing && input) {
            event.preventDefault();
            input.focus();
        }

        if (event.key === 'Escape' && document.activeElement === input) {
            input.blur();
        }
    });
}
