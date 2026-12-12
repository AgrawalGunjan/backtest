// Filters module for shared filter components

// Filter state
let currentStocks = [];
let currentFilters = {
    stocks: [],
    startDate: '',
    endDate: '',
    interval: 'monthly'
};

// Initialize filters
async function initializeFilters(containerId, onFilterChange) {
    try {
        showLoading();
        
        // Discover and load available stocks
        currentStocks = await discoverDataFiles();
        console.log('Found stocks:', currentStocks);
        
        // Create filter HTML
        createFilterHTML(containerId);
        
        // Set up event listeners
        setupFilterEventListeners(onFilterChange);
        
        // Set default values
        setDefaultFilterValues();
        
        hideLoading();
    } catch (error) {
        console.error('Error initializing filters:', error);
        showError(`Failed to initialize filters: ${error.message}`);
    }
}

// Create filter HTML with advanced multi-select dropdown
function createFilterHTML(containerId) {
    const container = document.getElementById(containerId);
    if (!container) {
        throw new Error(`Container with ID '${containerId}' not found`);
    }
    
    container.innerHTML = `
        <div class="filters-section">
            <div class="filter-group">
                <label for="stocks-select">Select Stocks/Indices:</label>
                <div class="multi-select-container">
                    <div class="multi-select-header" id="stocks-select">
                        <span class="placeholder">Select stocks/indices...</span>
                        <span class="arrow">▼</span>
                    </div>
                    <div class="multi-select-dropdown" id="stocks-dropdown">
                        ${currentStocks.map(stock => `
                            <div class="multi-select-option" data-value="${stock.id}">
                                <input type="checkbox" id="stock-${stock.id}" value="${stock.id}">
                                <label for="stock-${stock.id}">${stock.name}</label>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>

            <div class="filter-group">
                <label for="interval-select">Return Interval:</label>
                <select id="interval-select">
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly" selected>Monthly</option>
                    <option value="yearly">Yearly</option>
                    <option value="3yearly">3 Years</option>
                    <option value="5yearly">5 Years</option>
                    <option value="10yearly">10 Years</option>
                </select>
            </div>

            <div class="filter-group">
                <label for="date-from">From Date:</label>
                <input type="date" id="date-from" value="2015-01-01">
            </div>

            <div class="filter-group">
                <label for="date-to">To Date:</label>
                <input type="date" id="date-to" value="2023-12-31">
            </div>

            <button id="analyze-btn" class="analyze-btn">Analyze Returns</button>
        </div>
    `;
    addDropdownSearch(document.getElementById('stocks-dropdown'), document.getElementById('stocks-select'));
}

// Set up event listeners with advanced multi-select
function setupFilterEventListeners(onFilterChange) {
    const stocksSelect = document.getElementById('stocks-select');
    const stocksDropdown = document.getElementById('stocks-dropdown');
    const analyzeBtn = document.getElementById('analyze-btn');
    
    // Multi-select dropdown functionality
    stocksSelect.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleDropdown();
    });

    // Handle stock selection
    stocksDropdown.addEventListener('change', (e) => {
        if (e.target.type === 'checkbox') {
            updateSelectedStocksDisplay();
            updateCurrentFilters();
        }
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (!stocksSelect.contains(e.target) && !stocksDropdown.contains(e.target)) {
            closeDropdown();
        }
    });
    
    // Filter change events
    document.getElementById('date-from').addEventListener('change', updateCurrentFilters);
    document.getElementById('date-to').addEventListener('change', updateCurrentFilters);
    document.getElementById('interval-select').addEventListener('change', updateCurrentFilters);
    
    // Analyze button
    analyzeBtn.addEventListener('click', () => {
        if (validateFilters()) {
            onFilterChange(getCurrentFilters());
        }
    });
}

// Toggle dropdown open/close
function toggleDropdown() {
    const dropdown = document.getElementById('stocks-dropdown');
    const header = document.getElementById('stocks-select');
    
    if (dropdown.classList.contains('show')) {
        closeDropdown();
    } else {
        openDropdown();
    }
}

// Open dropdown
function openDropdown() {
    const dropdown = document.getElementById('stocks-dropdown');
    const header = document.getElementById('stocks-select');
    
    dropdown.classList.add('show');
    header.classList.add('active');
}

// Close dropdown
function closeDropdown() {
    const dropdown = document.getElementById('stocks-dropdown');
    const header = document.getElementById('stocks-select');
    
    dropdown.classList.remove('show');
    header.classList.remove('active');
}

// Update selected stocks display
function updateSelectedStocksDisplay() {
    const checkboxes = document.querySelectorAll('#stocks-dropdown input[type="checkbox"]:checked');
    const placeholder = document.querySelector('#stocks-select .placeholder');
    
    if (checkboxes.length === 0) {
        placeholder.textContent = 'Select stocks/indices...';
        placeholder.style.color = '#718096';
        return;
    }
    
    // Update placeholder to show count
    if (checkboxes.length === 1) {
        placeholder.textContent = `${checkboxes.length} stock selected`;
    } else {
        placeholder.textContent = `${checkboxes.length} stocks selected`;
    }
    placeholder.style.color = '#2d3748';
}

// Update current filters state
function updateCurrentFilters() {
    const checkboxes = document.querySelectorAll('#stocks-dropdown input[type="checkbox"]:checked');
    const selectedStocks = Array.from(checkboxes).map(checkbox => ({
        id: checkbox.value,
        ...currentStocks.find(stock => stock.id === checkbox.value)
    }));
    
    currentFilters = {
        stocks: selectedStocks,
        startDate: document.getElementById('date-from').value,
        endDate: document.getElementById('date-to').value,
        interval: document.getElementById('interval-select').value
    };
}

// Set default filter values
function setDefaultFilterValues() {
    // Select first few stocks by default
    const checkboxes = document.querySelectorAll('#stocks-dropdown input[type="checkbox"]');
    if (checkboxes.length > 0) {
        const defaultSelections = Math.min(3, checkboxes.length);
        for (let i = 0; i < defaultSelections; i++) {
            checkboxes[i].checked = true;
        }
    }
    
    updateSelectedStocksDisplay();
    updateCurrentFilters();
}

// Validate filters
function validateFilters() {
    if (currentFilters.stocks.length === 0) {
        alert('Please select at least one stock.');
        return false;
    }
    
    if (!currentFilters.startDate || !currentFilters.endDate) {
        alert('Please select both start and end dates.');
        return false;
    }
    
    if (new Date(currentFilters.startDate) >= new Date(currentFilters.endDate)) {
        alert('Start date must be before end date.');
        return false;
    }
    
    return true;
}

// Get current filter values
function getCurrentFilters() {
    return { ...currentFilters };
}

// Get filtered stock data based on date range
function getFilteredData(stockData, startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    return stockData.filter(item => {
        const itemDate = new Date(item.date);
        return itemDate >= start && itemDate <= end;
    });
}

// Get available date range for stocks
function getDateRange(stocks) {
    let minDate = new Date('2030-01-01');
    let maxDate = new Date('2000-01-01');
    
    stocks.forEach(stock => {
        if (stock.data && stock.data.length > 0) {
            const stockMinDate = new Date(Math.min(...stock.data.map(d => d.date)));
            const stockMaxDate = new Date(Math.max(...stock.data.map(d => d.date)));
            
            if (stockMinDate < minDate) minDate = stockMinDate;
            if (stockMaxDate > maxDate) maxDate = stockMaxDate;
        }
    });
    
    return {
        minDate: minDate.toISOString().split('T')[0],
        maxDate: maxDate.toISOString().split('T')[0]
    };
}

// Update date range inputs based on loaded data
function updateDateRangeInputs(stocks) {
    const { minDate, maxDate } = getDateRange(stocks);
    
    const startDateInput = document.getElementById('date-from');
    const endDateInput = document.getElementById('date-to');
    
    if (startDateInput && endDateInput) {
        startDateInput.min = minDate;
        startDateInput.max = maxDate;
        endDateInput.min = minDate;
        endDateInput.max = maxDate;
        
        // Update default values if they're outside the available range
        if (startDateInput.value < minDate) {
            startDateInput.value = minDate;
        }
        if (endDateInput.value > maxDate) {
            endDateInput.value = maxDate;
        }
    }
}

// Export functions for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    // Node.js environment
    module.exports = {
        initializeFilters,
        getCurrentFilters,
        getFilteredData,
        updateDateRangeInputs,
        validateFilters
    };
} 