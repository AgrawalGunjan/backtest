// analysis4.js - Switch Analysis Module

// Global variables for switch analysis
let currentStocks = [];
let switchAnalysisData = null;
let portfolioChart = null;
let priceChart = null;

// Initialize switch analysis
async function initializeSwitchAnalysis() {
    try {
        showLoading();
        console.log('Initializing Switch Analysis...');
        
        // Discover and load available stocks
        currentStocks = await discoverDataFiles();
        console.log('Found stocks:', currentStocks);
        
        // Initialize charts
        initializeSwitchCharts();
        
        // Setup custom filters and event listeners
        setupSwitchFilters();
        
        // Set default values from config
        setDefaultSwitchValues();
        
        hideLoading();
        console.log('Switch Analysis initialized successfully');
    } catch (error) {
        console.error('Error initializing switch analysis:', error);
        showError(`Failed to initialize switch analysis: ${error.message}`);
    }
}

// Setup switch-specific filters
function setupSwitchFilters() {
    // Populate stocks dropdown
    populateStocksDropdown();
    
    // Setup event listeners
    setupSwitchEventListeners();
}

// Populate stocks dropdown with 2-stock limit
function populateStocksDropdown() {
    const dropdown = document.getElementById('stocks-dropdown');
    if (!dropdown) return;
    
    dropdown.innerHTML = currentStocks.map(stock => `
        <div class="multi-select-option" data-value="${stock.id}">
            <input type="checkbox" id="stock-${stock.id}" value="${stock.id}">
            <label for="stock-${stock.id}">${stock.name}</label>
        </div>
    `).join('');
    addDropdownSearch(dropdown, document.getElementById('stocks-select'));
}

// Setup event listeners for switch analysis
function setupSwitchEventListeners() {
    const stocksSelect = document.getElementById('stocks-select');
    const stocksDropdown = document.getElementById('stocks-dropdown');
    const analyzeBtn = document.getElementById('analyze-switch-btn');
    
    // Multi-select dropdown functionality (limit to 2 stocks)
    stocksSelect?.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleSwitchDropdown();
    });

    // Handle stock selection with 2-stock limit
    stocksDropdown?.addEventListener('change', (e) => {
        if (e.target.type === 'checkbox') {
            handleStockSelection(e.target);
        }
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (!stocksSelect?.contains(e.target) && !stocksDropdown?.contains(e.target)) {
            closeSwitchDropdown();
        }
    });
    
    // Analyze button
    analyzeBtn?.addEventListener('click', performSwitchAnalysis);
    
    // Config input listeners
    document.getElementById('trading-cost')?.addEventListener('change', updateSwitchConfig);
    document.getElementById('tax-rate')?.addEventListener('change', updateSwitchConfig);
}

// Handle stock selection with 2-stock limit
function handleStockSelection(checkbox) {
    const checkedBoxes = document.querySelectorAll('#stocks-dropdown input[type="checkbox"]:checked');
    
    // Limit to 2 stocks
    if (checkedBoxes.length > 2) {
        checkbox.checked = false;
        showError('Please select exactly 2 stocks for switch analysis');
        return;
    }
    
    // Update display and benchmark dropdown
    updateSwitchStocksDisplay();
    updateBenchmarkDropdown();
}

// Update selected stocks display
function updateSwitchStocksDisplay() {
    const checkboxes = document.querySelectorAll('#stocks-dropdown input[type="checkbox"]:checked');
    const placeholder = document.querySelector('#stocks-select .placeholder');
    
    if (!placeholder) return;
    
    if (checkboxes.length === 0) {
        placeholder.textContent = 'Select exactly 2 stocks...';
        placeholder.style.color = '#718096';
    } else if (checkboxes.length === 1) {
        placeholder.textContent = '1 stock selected (need 1 more)';
        placeholder.style.color = '#f56500';
    } else if (checkboxes.length === 2) {
        placeholder.textContent = '2 stocks selected ✓';
        placeholder.style.color = '#38a169';
    }
}

// Update benchmark dropdown
function updateBenchmarkDropdown() {
    const checkboxes = document.querySelectorAll('#stocks-dropdown input[type="checkbox"]:checked');
    const benchmarkSelect = document.getElementById('benchmark-select');
    
    if (!benchmarkSelect) return;
    
    // Clear existing options
    benchmarkSelect.innerHTML = '<option value="">Select benchmark...</option>';
    
    // Add selected stocks as benchmark options
    checkboxes.forEach(checkbox => {
        const stock = currentStocks.find(s => s.id === checkbox.value);
        if (stock) {
            const option = document.createElement('option');
            option.value = stock.id;
            option.textContent = stock.name;
            benchmarkSelect.appendChild(option);
        }
    });
    
    // Select first stock as default benchmark
    if (checkboxes.length > 0) {
        benchmarkSelect.value = checkboxes[0].value;
    }
}

// Toggle dropdown
function toggleSwitchDropdown() {
    const dropdown = document.getElementById('stocks-dropdown');
    const header = document.getElementById('stocks-select');
    
    if (dropdown?.classList.contains('show')) {
        closeSwitchDropdown();
    } else {
        openSwitchDropdown();
    }
}

// Open dropdown
function openSwitchDropdown() {
    const dropdown = document.getElementById('stocks-dropdown');
    const header = document.getElementById('stocks-select');
    
    dropdown?.classList.add('show');
    header?.classList.add('active');
}

// Close dropdown
function closeSwitchDropdown() {
    const dropdown = document.getElementById('stocks-dropdown');
    const header = document.getElementById('stocks-select');
    
    dropdown?.classList.remove('show');
    header?.classList.remove('active');
}

// Set default values from configuration
function setDefaultSwitchValues() {
    const config = ANALYSIS_CONFIG.switch;
    
    document.getElementById('trading-cost').value = (config.tradingCost * 100).toFixed(1);
    document.getElementById('tax-rate').value = (config.taxRate * 100).toFixed(1);
    document.getElementById('date-from').value = config.defaultStartDate;
    document.getElementById('date-to').value = config.defaultEndDate;
}

// Update switch configuration
function updateSwitchConfig() {
    // Configuration is updated dynamically from form inputs
    console.log('Switch configuration updated');
}

// Get current switch configuration
function getSwitchConfig() {
    return {
        tradingCost: parseFloat(document.getElementById('trading-cost').value) / 100,
        taxRate: parseFloat(document.getElementById('tax-rate').value) / 100,
        startDate: document.getElementById('date-from').value,
        endDate: document.getElementById('date-to').value,
        eventType: document.getElementById('event-select').value,
        benchmarkStock: document.getElementById('benchmark-select').value
    };
}

// Validate switch analysis inputs
function validateSwitchInputs() {
    const checkedBoxes = document.querySelectorAll('#stocks-dropdown input[type="checkbox"]:checked');
    const config = getSwitchConfig();
    
    if (checkedBoxes.length !== 2) {
        showError('Please select exactly 2 stocks for switch analysis');
        return false;
    }
    
    if (!config.benchmarkStock) {
        showError('Please select a benchmark stock');
        return false;
    }
    
    if (!config.startDate || !config.endDate) {
        showError('Please select valid date range');
        return false;
    }
    
    if (new Date(config.startDate) >= new Date(config.endDate)) {
        showError('Start date must be before end date');
        return false;
    }
    
    return true;
}

// Main switch analysis function
async function performSwitchAnalysis() {
    try {
        if (!validateSwitchInputs()) return;
        
        showLoading();
        
        const checkedBoxes = document.querySelectorAll('#stocks-dropdown input[type="checkbox"]:checked');
        const selectedStocks = Array.from(checkedBoxes).map(checkbox => ({
            id: checkbox.value,
            ...currentStocks.find(stock => stock.id === checkbox.value)
        }));
        
        const config = getSwitchConfig();
        
        console.log('Starting switch analysis with:', {
            stocks: selectedStocks.map(s => s.name),
            config
        });
        
        // Load stock data
        const stocksData = await loadSwitchStockData(selectedStocks, config);
        
        // Perform switch analysis
        switchAnalysisData = await calculateSwitchStrategy(stocksData, config);
        
        // Update charts and tables
        updateSwitchResults(switchAnalysisData);
        
        hideLoading();
        
    } catch (error) {
        console.error('Switch analysis failed:', error);
        showError(`Switch analysis failed: ${error.message}`);
    }
}

// Load stock data for switch analysis
async function loadSwitchStockData(selectedStocks, config) {
    const stocksData = [];
    
    for (const stock of selectedStocks) {
        try {
            console.log(`Loading data for ${stock.name}...`);
            const data = await loadStockData(stock);
            
            if (data && data.length > 0) {
                // Filter by date range
                const filteredData = data.filter(item => {
                    const itemDate = new Date(item.date);
                    return itemDate >= new Date(config.startDate) && 
                           itemDate <= new Date(config.endDate);
                });
                
                stocksData.push({
                    ...stock,
                    data: filteredData
                });
            }
        } catch (error) {
            console.error(`Error loading data for ${stock.name}:`, error);
        }
    }
    
    return stocksData;
}

// Calculate switch strategy with event detection
async function calculateSwitchStrategy(stocksData, config) {
    console.log('Calculating switch strategy...', stocksData, config);
    
    if (stocksData.length !== 2) {
        throw new Error('Switch analysis requires exactly 2 stocks');
    }
    
    // Find common date range between both stocks
    const commonDates = findCommonDates(stocksData);
    console.log(`Found ${commonDates.length} common trading days`);
    
    // Initialize portfolio state
    const benchmarkStock = stocksData.find(s => s.id === config.benchmarkStock);
    const alternativeStock = stocksData.find(s => s.id !== config.benchmarkStock);
    
    if (!benchmarkStock || !alternativeStock) {
        throw new Error('Could not identify benchmark and alternative stocks');
    }
    
    // Calculate switch strategy
    const result = calculatePortfolioPerformance(
        benchmarkStock, 
        alternativeStock, 
        commonDates, 
        config
    );
    
    return result;
}

// Find common trading dates between stocks
function findCommonDates(stocksData) {
    if (stocksData.length !== 2) return [];
    
    const dates1 = new Set(stocksData[0].data.map(d => d.date.getTime()));
    const dates2 = new Set(stocksData[1].data.map(d => d.date.getTime()));
    
    // Find intersection of dates
    const commonDateTimes = [...dates1].filter(dateTime => dates2.has(dateTime));
    
    // Convert back to dates and sort
    const commonDates = commonDateTimes
        .map(dateTime => new Date(dateTime))
        .sort((a, b) => a - b);
    
    return commonDates;
}

// Calculate portfolio performance with switch strategy
function calculatePortfolioPerformance(benchmarkStock, alternativeStock, commonDates, config) {
    // Create merged data with both stocks for each common date
    const mergedData = createMergedData(benchmarkStock, alternativeStock, commonDates);
    
    // Calculate events for both stocks
    const events = detectAllEvents(mergedData, config.eventType);
    
    // Simulate portfolio with switches
    const portfolio = simulatePortfolioWithSwitches(mergedData, events, config);
    
    // Calculate buy-and-hold comparisons
    const buyHoldBenchmark = calculateBuyAndHold(benchmarkStock, commonDates);
    const buyHoldAlternative = calculateBuyAndHold(alternativeStock, commonDates);
    
    return {
        switches: portfolio.switches,
        portfolioValue: portfolio.portfolioValue,
        performance: {
            switchStrategy: portfolio.finalValue,
            buyHoldBenchmark: buyHoldBenchmark.finalValue,
            buyHoldAlternative: buyHoldAlternative.finalValue,
            totalSwitches: portfolio.switches.length,
            totalCosts: portfolio.totalCosts,
            totalTaxes: portfolio.totalTaxes
        },
        costs: {
            tradingCosts: portfolio.totalCosts,
            taxes: portfolio.totalTaxes,
            totalCosts: portfolio.totalCosts + portfolio.totalTaxes
        },
        stocks: {
            benchmark: benchmarkStock,
            alternative: alternativeStock
        }
    };
}

// Create merged data structure with both stocks
function createMergedData(benchmarkStock, alternativeStock, commonDates) {
    const mergedData = [];
    
    for (const date of commonDates) {
        const benchmarkEntry = benchmarkStock.data.find(d => d.date.getTime() === date.getTime());
        const alternativeEntry = alternativeStock.data.find(d => d.date.getTime() === date.getTime());
        
        if (benchmarkEntry && alternativeEntry) {
            mergedData.push({
                date: date,
                benchmark: {
                    close: benchmarkEntry.close,
                    high: benchmarkEntry.high || benchmarkEntry.close,
                    low: benchmarkEntry.low || benchmarkEntry.close,
                    volume: benchmarkEntry.volume || 0
                },
                alternative: {
                    close: alternativeEntry.close,
                    high: alternativeEntry.high || alternativeEntry.close,
                    low: alternativeEntry.low || alternativeEntry.close,
                    volume: alternativeEntry.volume || 0
                }
            });
        }
    }
    
    return mergedData;
}

// Detect all events (ATH, 52WH, 52WL) for both stocks
function detectAllEvents(mergedData, eventType) {
    const events = [];
    
    for (let i = 0; i < mergedData.length; i++) {
        const currentData = mergedData[i];
        
        // Check benchmark stock events
        if (isEvent(mergedData, i, 'benchmark', eventType)) {
            events.push({
                date: currentData.date,
                stock: 'benchmark',
                eventType: getEventTypeForData(mergedData, i, 'benchmark', eventType),
                price: currentData.benchmark.close,
                switchTo: 'alternative'
            });
        }
        
        // Check alternative stock events
        if (isEvent(mergedData, i, 'alternative', eventType)) {
            events.push({
                date: currentData.date,
                stock: 'alternative',
                eventType: getEventTypeForData(mergedData, i, 'alternative', eventType),
                price: currentData.alternative.close,
                switchTo: 'benchmark'
            });
        }
    }
    
    return events;
}

// Check if current data point represents an event
function isEvent(mergedData, index, stockKey, eventType) {
    const currentPrice = mergedData[index][stockKey].close;
    
    switch (eventType) {
        case 'ath':
            return isAllTimeHigh(mergedData, index, stockKey);
        case '52wh':
            return is52WeekHigh(mergedData, index, stockKey);
        case '52wl':
            return is52WeekLow(mergedData, index, stockKey);
        case 'any':
            return isAllTimeHigh(mergedData, index, stockKey) || 
                   is52WeekHigh(mergedData, index, stockKey) || 
                   is52WeekLow(mergedData, index, stockKey);
        default:
            return false;
    }
}

// Get specific event type for data point
function getEventTypeForData(mergedData, index, stockKey, eventType) {
    if (eventType !== 'any') return eventType;
    
    if (isAllTimeHigh(mergedData, index, stockKey)) return 'ath';
    if (is52WeekHigh(mergedData, index, stockKey)) return '52wh';
    if (is52WeekLow(mergedData, index, stockKey)) return '52wl';
    
    return 'unknown';
}

// Check if current price is All-Time High
function isAllTimeHigh(mergedData, index, stockKey) {
    const currentPrice = mergedData[index][stockKey].close;
    
    // Check all previous prices
    for (let i = 0; i < index; i++) {
        if (mergedData[i][stockKey].close >= currentPrice) {
            return false;
        }
    }
    
    return index > 0; // Must have at least one previous data point
}

// Check if current price is 52-Week High
function is52WeekHigh(mergedData, index, stockKey) {
    const currentPrice = mergedData[index][stockKey].close;
    const currentDate = mergedData[index].date;
    const oneYearAgo = new Date(currentDate.getTime() - (365 * 24 * 60 * 60 * 1000));
    
    // Check prices in the last 52 weeks
    for (let i = 0; i < index; i++) {
        const entryDate = mergedData[i].date;
        if (entryDate >= oneYearAgo && mergedData[i][stockKey].close >= currentPrice) {
            return false;
        }
    }
    
    // Must have at least 30 days of data to consider 52-week high
    const thirtyDaysAgo = new Date(currentDate.getTime() - (30 * 24 * 60 * 60 * 1000));
    const hasEnoughHistory = mergedData.some((entry, i) => i < index && entry.date <= thirtyDaysAgo);
    
    return hasEnoughHistory;
}

// Check if current price is 52-Week Low
function is52WeekLow(mergedData, index, stockKey) {
    const currentPrice = mergedData[index][stockKey].close;
    const currentDate = mergedData[index].date;
    const oneYearAgo = new Date(currentDate.getTime() - (365 * 24 * 60 * 60 * 1000));
    
    // Check prices in the last 52 weeks
    for (let i = 0; i < index; i++) {
        const entryDate = mergedData[i].date;
        if (entryDate >= oneYearAgo && mergedData[i][stockKey].close <= currentPrice) {
            return false;
        }
    }
    
    // Must have at least 30 days of data to consider 52-week low
    const thirtyDaysAgo = new Date(currentDate.getTime() - (30 * 24 * 60 * 60 * 1000));
    const hasEnoughHistory = mergedData.some((entry, i) => i < index && entry.date <= thirtyDaysAgo);
    
    return hasEnoughHistory;
}

// Simulate portfolio performance with switches
function simulatePortfolioWithSwitches(mergedData, events, config) {
    const initialInvestment = 100000; // Starting with ₹1,00,000
    let currentStock = 'benchmark'; // Start with benchmark stock
    let shares = 0;
    let cashValue = initialInvestment;
    let totalCosts = 0;
    let totalTaxes = 0;
    let lastSwitchEvent = null;
    let lastPurchasePrice = 0;
    
    const switches = [];
    const portfolioValue = [];
    
    // Initial purchase of benchmark stock
    const initialPrice = mergedData[0].benchmark.close;
    const initialTradingCost = cashValue * config.tradingCost;
    shares = (cashValue - initialTradingCost) / initialPrice;
    cashValue = 0;
    totalCosts += initialTradingCost;
    lastPurchasePrice = initialPrice;
    
    switches.push({
        date: mergedData[0].date,
        action: 'Initial Purchase',
        fromStock: null,
        toStock: 'benchmark',
        price: initialPrice,
        shares: shares,
        value: shares * initialPrice,
        tradingCost: initialTradingCost,
        tax: 0,
        reason: 'Initial investment'
    });
    
    // Process each day
    for (let i = 0; i < mergedData.length; i++) {
        const data = mergedData[i];
        const currentPrice = data[currentStock].close;
        const currentValue = shares * currentPrice;
        
        // Record daily portfolio value
        portfolioValue.push({
            date: data.date,
            value: currentValue,
            stock: currentStock,
            shares: shares,
            price: currentPrice
        });
        
        // Check for events on this date
        const dayEvents = events.filter(event => 
            event.date.getTime() === data.date.getTime()
        );
        
        // Process switches
        for (const event of dayEvents) {
            // Only switch if:
            // 1. Event is for the current stock we're holding
            // 2. Event is different from the last switch event
            if (event.stock === currentStock && 
                (!lastSwitchEvent || lastSwitchEvent !== event.eventType)) {
                
                // Sell current position
                const sellPrice = currentPrice;
                const sellValue = shares * sellPrice;
                const sellTradingCost = sellValue * config.tradingCost;
                
                // Calculate tax on gains
                const gain = (sellPrice - lastPurchasePrice) * shares;
                const tax = gain > 0 ? gain * config.taxRate : 0;
                
                const netSellValue = sellValue - sellTradingCost - tax;
                
                // Buy new position
                const newStock = event.switchTo;
                const buyPrice = data[newStock].close;
                const buyTradingCost = netSellValue * config.tradingCost;
                const buyValue = netSellValue - buyTradingCost;
                const newShares = buyValue / buyPrice;
                
                // Update portfolio state
                totalCosts += sellTradingCost + buyTradingCost;
                totalTaxes += tax;
                shares = newShares;
                currentStock = newStock;
                lastSwitchEvent = event.eventType;
                lastPurchasePrice = buyPrice;
                
                // Record switch
                switches.push({
                    date: data.date,
                    action: 'Switch',
                    fromStock: event.stock,
                    toStock: newStock,
                    sellPrice: sellPrice,
                    buyPrice: buyPrice,
                    shares: newShares,
                    value: newShares * buyPrice,
                    tradingCost: sellTradingCost + buyTradingCost,
                    tax: tax,
                    reason: `${event.eventType.toUpperCase()} event`,
                    eventType: event.eventType
                });
                
                console.log(`Switch on ${data.date.toISOString().split('T')[0]}: ${event.stock} → ${newStock} (${event.eventType})`);
            }
        }
    }
    
    // Final portfolio value
    const finalData = mergedData[mergedData.length - 1];
    const finalPrice = finalData[currentStock].close;
    const finalValue = shares * finalPrice;
    
    return {
        switches,
        portfolioValue,
        finalValue,
        totalCosts,
        totalTaxes,
        initialInvestment,
        finalStock: currentStock,
        finalShares: shares
    };
}

// Calculate buy-and-hold performance
function calculateBuyAndHold(stock, commonDates) {
    const initialInvestment = 100000;
    
    // Find prices for first and last common dates
    const firstDate = commonDates[0];
    const lastDate = commonDates[commonDates.length - 1];
    
    const firstEntry = stock.data.find(d => d.date.getTime() === firstDate.getTime());
    const lastEntry = stock.data.find(d => d.date.getTime() === lastDate.getTime());
    
    if (!firstEntry || !lastEntry) {
        return { finalValue: initialInvestment };
    }
    
    const initialPrice = firstEntry.close;
    const finalPrice = lastEntry.close;
    
    // Simple buy and hold (no trading costs for comparison)
    const shares = initialInvestment / initialPrice;
    const finalValue = shares * finalPrice;
    
    return {
        finalValue,
        shares,
        initialPrice,
        finalPrice,
        return: ((finalValue - initialInvestment) / initialInvestment) * 100
    };
}

// Initialize charts for switch analysis
function initializeSwitchCharts() {
    // Portfolio value chart
    const portfolioCtx = document.getElementById('portfolio-chart');
    if (portfolioCtx) {
        portfolioChart = new Chart(portfolioCtx, {
            type: 'line',
            data: { datasets: [] },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        type: 'time',
                        time: {
                            unit: 'month'
                        },
                        title: {
                            display: true,
                            text: 'Date'
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Portfolio Value'
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    },
                    title: {
                        display: true,
                        text: 'Portfolio Value Over Time'
                    }
                }
            }
        });
    }
    
    // Price chart with switch points
    const priceCtx = document.getElementById('price-chart-with-switches');
    if (priceCtx) {
        priceChart = new Chart(priceCtx, {
            type: 'line',
            data: { datasets: [] },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        type: 'time',
                        time: {
                            unit: 'month'
                        },
                        title: {
                            display: true,
                            text: 'Date'
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Price'
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    },
                    title: {
                        display: true,
                        text: 'Stock Prices with Switch Points'
                    }
                }
            }
        });
    }
}

// Update switch analysis results (placeholder)
function updateSwitchResults(analysisData) {
    console.log('Updating switch results:', analysisData);
    
    // Update summary table
    updateSwitchSummaryTable(analysisData);
    
    // Update comparison table
    updateComparisonTable(analysisData);
    
    // Update switch history
    updateSwitchHistoryTable(analysisData);
    
    // Update cost analysis
    updateCostAnalysisTable(analysisData);
    
    // Update charts
    updateSwitchCharts(analysisData);
}

// Update switch summary table
function updateSwitchSummaryTable(data) {
    const container = document.getElementById('switch-summary-table');
    if (!container) return;
    
    const performance = data.performance;
    const initialInvestment = 100000;
    
    const switchReturn = ((performance.switchStrategy - initialInvestment) / initialInvestment * 100).toFixed(2);
    const benchmarkReturn = ((performance.buyHoldBenchmark - initialInvestment) / initialInvestment * 100).toFixed(2);
    const alternativeReturn = ((performance.buyHoldAlternative - initialInvestment) / initialInvestment * 100).toFixed(2);
    
    container.innerHTML = `
        <table class="stats-table">
            <thead>
                <tr>
                    <th>Strategy</th>
                    <th>Final Value (₹)</th>
                    <th>Total Return (%)</th>
                    <th>Outperformance vs Benchmark</th>
                    <th>Outperformance vs Alternative</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td><strong>Switch Strategy</strong></td>
                    <td>₹${performance.switchStrategy.toLocaleString()}</td>
                    <td class="${switchReturn >= 0 ? 'positive' : 'negative'}">${switchReturn}%</td>
                    <td class="${(switchReturn - benchmarkReturn) >= 0 ? 'positive' : 'negative'}">
                        ${(switchReturn - benchmarkReturn).toFixed(2)}%
                    </td>
                    <td class="${(switchReturn - alternativeReturn) >= 0 ? 'positive' : 'negative'}">
                        ${(switchReturn - alternativeReturn).toFixed(2)}%
                    </td>
                </tr>
                <tr>
                    <td>Buy & Hold ${data.stocks.benchmark.name}</td>
                    <td>₹${performance.buyHoldBenchmark.toLocaleString()}</td>
                    <td class="${benchmarkReturn >= 0 ? 'positive' : 'negative'}">${benchmarkReturn}%</td>
                    <td>-</td>
                    <td class="${(benchmarkReturn - alternativeReturn) >= 0 ? 'positive' : 'negative'}">
                        ${(benchmarkReturn - alternativeReturn).toFixed(2)}%
                    </td>
                </tr>
                <tr>
                    <td>Buy & Hold ${data.stocks.alternative.name}</td>
                    <td>₹${performance.buyHoldAlternative.toLocaleString()}</td>
                    <td class="${alternativeReturn >= 0 ? 'positive' : 'negative'}">${alternativeReturn}%</td>
                    <td class="${(alternativeReturn - benchmarkReturn) >= 0 ? 'positive' : 'negative'}">
                        ${(alternativeReturn - benchmarkReturn).toFixed(2)}%
                    </td>
                    <td>-</td>
                </tr>
            </tbody>
        </table>
    `;
}

// Update comparison table
function updateComparisonTable(data) {
    const container = document.getElementById('comparison-table');
    if (!container) return;
    
    const performance = data.performance;
    
    container.innerHTML = `
        <table class="stats-table">
            <thead>
                <tr>
                    <th>Metric</th>
                    <th>Switch Strategy</th>
                    <th>Buy & Hold Benchmark</th>
                    <th>Buy & Hold Alternative</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>Total Switches</td>
                    <td>${performance.totalSwitches}</td>
                    <td>0</td>
                    <td>0</td>
                </tr>
                <tr>
                    <td>Trading Costs</td>
                    <td>₹${data.costs.tradingCosts.toLocaleString()}</td>
                    <td>₹0</td>
                    <td>₹0</td>
                </tr>
                <tr>
                    <td>Taxes Paid</td>
                    <td>₹${data.costs.taxes.toLocaleString()}</td>
                    <td>₹0</td>
                    <td>₹0</td>
                </tr>
                <tr>
                    <td>Total Costs</td>
                    <td>₹${data.costs.totalCosts.toLocaleString()}</td>
                    <td>₹0</td>
                    <td>₹0</td>
                </tr>
                <tr>
                    <td><strong>Net Final Value</strong></td>
                    <td><strong>₹${performance.switchStrategy.toLocaleString()}</strong></td>
                    <td><strong>₹${performance.buyHoldBenchmark.toLocaleString()}</strong></td>
                    <td><strong>₹${performance.buyHoldAlternative.toLocaleString()}</strong></td>
                </tr>
            </tbody>
        </table>
    `;
}

// Update switch history table
function updateSwitchHistoryTable(data) {
    const container = document.getElementById('switch-history-table');
    if (!container) return;
    
    if (data.switches.length === 0) {
        container.innerHTML = '<p>No switches occurred during the analysis period.</p>';
        return;
    }
    
    const switchRows = data.switches.map(sw => `
        <tr>
            <td>${sw.date.toLocaleDateString()}</td>
            <td>${sw.action}</td>
            <td>${sw.fromStock || 'Cash'}</td>
            <td>${sw.toStock}</td>
            <td>${sw.reason}</td>
            <td>₹${(sw.sellPrice || sw.price || 0).toFixed(2)}</td>
            <td>₹${(sw.buyPrice || sw.price || 0).toFixed(2)}</td>
            <td>${sw.shares.toFixed(0)}</td>
            <td>₹${sw.value.toLocaleString()}</td>
            <td>₹${sw.tradingCost.toFixed(0)}</td>
            <td>₹${sw.tax.toFixed(0)}</td>
        </tr>
    `).join('');
    
    container.innerHTML = `
        <div style="overflow-x: auto;">
            <table class="stats-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Action</th>
                        <th>From Stock</th>
                        <th>To Stock</th>
                        <th>Reason</th>
                        <th>Sell Price</th>
                        <th>Buy Price</th>
                        <th>Shares</th>
                        <th>Position Value</th>
                        <th>Trading Cost</th>
                        <th>Tax</th>
                    </tr>
                </thead>
                <tbody>
                    ${switchRows}
                </tbody>
            </table>
        </div>
    `;
}

// Update cost analysis table
function updateCostAnalysisTable(data) {
    const container = document.getElementById('cost-analysis-table');
    if (!container) return;
    
    const performance = data.performance;
    const costs = data.costs;
    const initialInvestment = 100000;
    
    // Calculate what the return would be without costs
    const grossReturn = performance.switchStrategy + costs.totalCosts;
    const costImpact = ((costs.totalCosts / initialInvestment) * 100).toFixed(2);
    const costAsPercentOfGain = costs.totalCosts / (grossReturn - initialInvestment) * 100;
    
    container.innerHTML = `
        <table class="stats-table">
            <thead>
                <tr>
                    <th>Cost Component</th>
                    <th>Amount (₹)</th>
                    <th>% of Initial Investment</th>
                    <th>Per Switch (Avg)</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>Trading Costs</td>
                    <td>₹${costs.tradingCosts.toLocaleString()}</td>
                    <td>${((costs.tradingCosts / initialInvestment) * 100).toFixed(2)}%</td>
                    <td>₹${(costs.tradingCosts / Math.max(performance.totalSwitches, 1)).toFixed(0)}</td>
                </tr>
                <tr>
                    <td>Taxes on Gains</td>
                    <td>₹${costs.taxes.toLocaleString()}</td>
                    <td>${((costs.taxes / initialInvestment) * 100).toFixed(2)}%</td>
                    <td>₹${(costs.taxes / Math.max(performance.totalSwitches, 1)).toFixed(0)}</td>
                </tr>
                <tr>
                    <td><strong>Total Costs</strong></td>
                    <td><strong>₹${costs.totalCosts.toLocaleString()}</strong></td>
                    <td><strong>${costImpact}%</strong></td>
                    <td><strong>₹${(costs.totalCosts / Math.max(performance.totalSwitches, 1)).toFixed(0)}</strong></td>
                </tr>
                <tr>
                    <td colspan="4" style="text-align: center; padding-top: 15px;">
                        <em>Costs reduced portfolio returns by ${costImpact}% of initial investment</em>
                    </td>
                </tr>
            </tbody>
        </table>
    `;
}

// Update switch charts
function updateSwitchCharts(data) {
    console.log('Updating switch charts...', data);
    
    // Update portfolio value chart
    updatePortfolioChart(data);
    
    // Update price chart with switch points
    updatePriceChartWithSwitches(data);
}

// Update portfolio value chart
function updatePortfolioChart(data) {
    if (!portfolioChart) return;
    
    const datasets = [{
        label: 'Switch Strategy Portfolio Value',
        data: data.portfolioValue.map(pv => ({
            x: pv.date,
            y: pv.value
        })),
        borderColor: '#667eea',
        backgroundColor: '#667eea20',
        fill: false,
        tension: 0.1
    }];
    
    // Add switch points as scatter plot
    if (data.switches.length > 0) {
        datasets.push({
            label: 'Switch Points',
            data: data.switches
                .filter(sw => sw.action === 'Switch')
                .map(sw => ({
                    x: sw.date,
                    y: sw.value
                })),
            borderColor: '#ff6384',
            backgroundColor: '#ff6384',
            pointRadius: 8,
            pointHoverRadius: 10,
            showLine: false,
            type: 'scatter'
        });
    }
    
    portfolioChart.data.datasets = datasets;
    portfolioChart.options.plugins.title.text = `Portfolio Value Over Time (${data.performance.totalSwitches} switches)`;
    portfolioChart.update();
}

// Update price chart with switch points
function updatePriceChartWithSwitches(data) {
    if (!priceChart) return;
    
    // Get merged data for price display
    const benchmarkData = data.portfolioValue.map(pv => ({
        x: pv.date,
        y: pv.stock === 'benchmark' ? pv.price : null
    })).filter(d => d.y !== null);
    
    const alternativeData = data.portfolioValue.map(pv => ({
        x: pv.date,
        y: pv.stock === 'alternative' ? pv.price : null
    })).filter(d => d.y !== null);
    
    const datasets = [
        {
            label: data.stocks.benchmark.name,
            data: benchmarkData,
            borderColor: '#36A2EB',
            backgroundColor: '#36A2EB20',
            fill: false,
            tension: 0.1
        },
        {
            label: data.stocks.alternative.name,
            data: alternativeData,
            borderColor: '#FFCE56',
            backgroundColor: '#FFCE5620',
            fill: false,
            tension: 0.1
        }
    ];
    
    // Add switch points
    if (data.switches.length > 0) {
        const switchPoints = data.switches
            .filter(sw => sw.action === 'Switch')
            .map(sw => ({
                x: sw.date,
                y: sw.sellPrice || sw.buyPrice
            }));
            
        datasets.push({
            label: 'Switch Events',
            data: switchPoints,
            borderColor: '#FF6384',
            backgroundColor: '#FF6384',
            pointRadius: 6,
            pointHoverRadius: 8,
            showLine: false,
            type: 'scatter'
        });
    }
    
    priceChart.data.datasets = datasets;
    priceChart.options.plugins.title.text = 'Stock Prices with Switch Points';
    priceChart.update();
}

// Initialize when DOM loads
document.addEventListener('DOMContentLoaded', initializeSwitchAnalysis); 