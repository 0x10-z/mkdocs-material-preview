// Selects the same tab in every tab set of the page, like the `content.tabs.link` feature.
document.addEventListener('change', event => {
    const input = event.target;
    const set = input instanceof HTMLInputElement && input.closest('.tabbed-set[data-linked]');
    if (!set || input.parentElement !== set) return;

    const labelOf = tab => tab.labels?.[0]?.textContent.trim();
    const label = labelOf(input);
    for (const tab of document.querySelectorAll('.tabbed-set[data-linked] > input')) {
        if (labelOf(tab) === label) tab.checked = true;
    }
});
