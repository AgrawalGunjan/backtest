// Type-to-filter box at the top of a Stocks/Indices picker, shared by every analysis page.
// Call it each time the picker's options are filled. It only hides options; ticked ones stay ticked.
function addDropdownSearch(dropdown, header) {
    const box = document.createElement('input');
    box.type = 'search';
    box.className = 'dropdown-search';
    box.placeholder = 'Type to search...';
    box.setAttribute('aria-label', 'Search stocks, indices and funds');
    // Spaces are ignored, so "nifty 50" finds "NIFTY  50" and "smallcap" finds "SMALL CAP"
    const squash = text => text.toLowerCase().replace(/\s+/g, '');
    box.addEventListener('input', () => {
        const term = squash(box.value);
        dropdown.querySelectorAll('.multi-select-option').forEach(option => {
            option.style.display = squash(option.textContent).includes(term) ? '' : 'none';
        });
    });
    dropdown.prepend(box);

    // Opening the picker puts the cursor in the box, so typing filters straight away
    if (header && !header.dataset.searchReady) {
        header.dataset.searchReady = 'true';
        header.addEventListener('click', () => setTimeout(() => {
            const current = dropdown.querySelector('.dropdown-search');
            if (current && dropdown.classList.contains('show')) current.focus();
        }));
    }
}
