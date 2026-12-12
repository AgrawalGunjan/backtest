// Analysis 1 - Returns Analysis and Performance Statistics (Enhanced)

// Global variables
let stockData = {};
let selectedStocks = [];
let loadedStocks = [];
let currentAnalysisData = null;
let detailedReturnsData = {}; // Store detailed returns for each stock

// Table control variables
let currentTableData = [];
let filteredTableData = [];
let currentPage = 1;
let rowsPerPage = 50;
let sortColumn = '';
let sortDirection = 'asc';

// Initialize the analysis page
async function initializeAnalysis() {
    try {
        // Destroy any existing charts first
        destroyCharts();
        
        // Initialize charts
        initializeCharts();
        
        // Initialize filters with callback
        await initializeFilters('filters-container', handleFilterChange);
        
        // Setup detailed table controls if elements exist
        if (document.getElementById('details-stock-select')) {
            setupTableControls();
        }
        
        console.log('Analysis page initialized successfully');
    } catch (error) {
        console.error('Error initializing analysis:', error);
        showError(`Failed to initialize analysis: ${error.message}`);
    }
}

// Handle filter changes (Enhanced Analysis)
async function handleFilterChange(filters) {
    if (filters.stocks.length === 0) {
        showError('Please select at least one stock or index to analyze.');
        return;
    }
    
    showLoading();
    
    try {
        const fromDate = new Date(filters.startDate);
        const toDate = new Date(filters.endDate);
        const interval = filters.interval;
        
        if (fromDate >= toDate) {
            throw new Error('From date must be before to date.');
        }
        
        const datasets = [];
        const statsData = [];
        
        // Clear previous detailed returns data
        detailedReturnsData = {};
        
        console.log(`Processing ${filters.stocks.length} selected stocks:`, filters.stocks);
        
        for (const stock of filters.stocks) {
            try {
                console.log(`Loading data for ${stock.name}... (Files: ${stock.files.length})`);
                const data = await loadStockData(stock);
                console.log(`Loaded ${data.length} data points for ${stock.name}`);
                
                if (data.length < 2) {
                    console.warn(`Insufficient data for ${stock.name}: only ${data.length} data points`);
                    continue;
                }
                
                // Log date range of actual data
                if (data.length > 0) {
                    const dataStartDate = new Date(Math.min(...data.map(d => d.date)));
                    const dataEndDate = new Date(Math.max(...data.map(d => d.date)));
                    console.log(`${stock.name} data range: ${dataStartDate.toDateString()} to ${dataEndDate.toDateString()}`);
                    console.log(`Filter date range: ${fromDate.toDateString()} to ${toDate.toDateString()}`);
                }
                
                const returns = calculateReturnsEnhanced(data, interval, fromDate, toDate);
                console.log(`Calculated ${returns.length} returns for ${stock.name}`);
                
                if (returns.length === 0) {
                    console.warn(`No returns calculated for ${stock.name} in the selected date range. Check if filter dates overlap with data dates.`);
                    continue;
                }
                
                // Store returns data for the details table
                detailedReturnsData[stock.id] = returns;
                
                datasets.push({
                    name: stock.name,
                    data: returns
                });
                
                const stats = calculateStatisticsEnhanced(returns);
                statsData.push({
                    name: stock.name,
                    ...stats
                });
                
                console.log(`Successfully processed ${stock.name}`);
                
            } catch (error) {
                console.error(`Error processing ${stock.name}:`, error);
            }
        }
        
        console.log(`Final datasets count: ${datasets.length}, statsData count: ${statsData.length}`);
        
        if (datasets.length === 0) {
            throw new Error('No data available for the selected stocks and date range.');
        }
        
        // Store current analysis data
        currentAnalysisData = {
            datasets: datasets,
            statsData: statsData,
            filters: filters
        };
        
        // Use modular chart functions
        updateReturnsChartEnhanced(datasets);
        updatePriceChartEnhanced(datasets);
        updateStatisticsEnhanced(statsData);
        updateDetailsStockOptions();
        
    } catch (error) {
        console.error('Analysis error:', error);
        showError(error.message);
    } finally {
        hideLoading();
    }
}

// Load stock data for analysis
async function loadStockDataForAnalysis(stocks) {
    const loadedStocks = [];
    
    for (const stock of stocks) {
        try {
            const data = await loadStockData(stock);
            loadedStocks.push({
                ...stock,
                data: data
            });
        } catch (error) {
            console.error(`Failed to load data for ${stock.name}:`, error);
        }
    }
    
    return loadedStocks;
}

// Calculate returns for all stocks
function calculateReturnsForStocks(stocks, interval) {
    return stocks.map(stock => ({
        name: stock.name,
        returns: calculateReturns(stock.data, interval)
    })).filter(stock => stock.returns.length > 0);
}

// Calculate returns for a single stock (Simple version)
function calculateReturns(data, interval) {
    if (!data || data.length < 2) {
        return [];
    }
    
    const returns = [];
    let i = 0;
    
    while (i < data.length) {
        const startDate = data[i].date;
        const targetEndDate = getTargetEndDate(startDate, interval);
        const nearestEnd = findNearestEndDate(data, targetEndDate, i);
        
        if (nearestEnd.index !== -1) {
            const startPrice = data[i].close;
            const endPrice = data[nearestEnd.index].close;
            const returnPercent = ((endPrice - startPrice) / startPrice) * 100;
            
            returns.push(returnPercent);
            i = nearestEnd.index;
        } else {
            break;
        }
    }
    
    return returns;
}

// Helper function to find nearest end date in full data
function findNearestEndDateInFullData(data, targetEndDate, startDate) {
    let nearestPoint = null;
    
    for (const point of data) {
        if (point.date > startDate && point.date <= targetEndDate) {
            if (!nearestPoint || point.date > nearestPoint.date) {
                nearestPoint = point;
            }
        }
    }
    
    return nearestPoint;
}

// Helper function to find nearest end date (existing simple version)
function findNearestEndDate(data, targetEndDate, startIndex) {
    let nearestIndex = -1;
    let nearestDate = null;
    
    for (let i = startIndex + 1; i < data.length; i++) {
        if (data[i].date <= targetEndDate) {
            if (!nearestDate || data[i].date > nearestDate) {
                nearestDate = data[i].date;
                nearestIndex = i;
            }
        }
    }
    
    return { index: nearestIndex, date: nearestDate };
}

// Helper function to calculate target end date based on interval
function getTargetEndDate(startDate, interval) {
    const targetDate = new Date(startDate);
    
    switch (interval) {
        case 'daily':
            targetDate.setDate(targetDate.getDate() + 1);
            break;
        case 'weekly':
            targetDate.setDate(targetDate.getDate() + 7);
            break;
        case 'monthly':
            targetDate.setMonth(targetDate.getMonth() + 1);
            break;
        case 'yearly':
            targetDate.setFullYear(targetDate.getFullYear() + 1);
            break;
        case '3yearly':
            targetDate.setFullYear(targetDate.getFullYear() + 3);
            break;
        case '5yearly':
            targetDate.setFullYear(targetDate.getFullYear() + 5);
            break;
        case '10yearly':
            targetDate.setFullYear(targetDate.getFullYear() + 10);
            break;
        default:
            throw new Error(`Unknown interval: ${interval}`);
    }
    
    return targetDate;
}

// Calculate statistics for all stocks
function calculateStatisticsForStocks(returnsData, interval) {
    return returnsData.map(stock => calculateStatistics(stock, interval));
}

// Calculate statistics for a single stock
function calculateStatistics(stockReturns, interval) {
    const returns = stockReturns.returns;
    
    if (returns.length === 0) {
        return {
            stock: stockReturns.name,
            totalReturn: 0,
            annualizedReturn: 0,
            averageReturn: 0,
            standardDeviation: 0,
            bestReturn: 0,
            worstReturn: 0,
            positivePeriods: 0,
            totalPeriods: 0
        };
    }
    
    // Calculate basic statistics
    const totalReturn = returns.reduce((total, ret) => total * (1 + ret / 100), 1) - 1;
    const averageReturn = returns.reduce((sum, ret) => sum + ret, 0) / returns.length;
    
    // Calculate standard deviation
    const variance = returns.reduce((sum, ret) => sum + Math.pow(ret - averageReturn, 2), 0) / returns.length;
    const standardDeviation = Math.sqrt(variance);
    
    const bestReturn = Math.max(...returns);
    const worstReturn = Math.min(...returns);
    const positivePeriods = returns.filter(ret => ret > 0).length;
    
    // Calculate annualized return
    let periodsPerYear = 12; // default to monthly
    switch(interval) {
        case 'daily': periodsPerYear = 252; break;
        case 'weekly': periodsPerYear = 52; break;
        case 'monthly': periodsPerYear = 12; break;
        case 'yearly': periodsPerYear = 1; break;
        case '3yearly': periodsPerYear = 1/3; break;
        case '5yearly': periodsPerYear = 1/5; break;
        case '10yearly': periodsPerYear = 1/10; break;
    }
    
    const years = returns.length / periodsPerYear;
    const annualizedReturn = years > 0 ? (Math.pow(1 + totalReturn, 1/years) - 1) * 100 : 0;
    
    return {
        stock: stockReturns.name,
        totalReturn: totalReturn * 100,
        annualizedReturn: annualizedReturn,
        averageReturn: averageReturn,
        standardDeviation: standardDeviation,
        bestReturn: bestReturn,
        worstReturn: worstReturn,
        positivePeriods: positivePeriods,
        totalPeriods: returns.length
    };
}

// Export data functionality
function exportAnalysisData() {
    if (!currentAnalysisData) {
        alert('No data to export. Please run an analysis first.');
        return;
    }
    
    exportChartsAsCSV(
        currentAnalysisData.stocksData,
        currentAnalysisData.returnsData,
        currentAnalysisData.filters.interval
    );
}

// Add export button to the page
function addExportButton() {
    const exportBtn = document.createElement('button');
    exportBtn.id = 'export-btn';
    exportBtn.textContent = 'Export Data as CSV';
    exportBtn.className = 'export-btn';
    exportBtn.onclick = exportAnalysisData;
    
    // Add to filters container or create a separate container
    const filtersContainer = document.getElementById('filters-container');
    if (filtersContainer) {
        filtersContainer.appendChild(exportBtn);
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeAnalysis();
    addExportButton();
    
    // Handle window resize
    window.addEventListener('resize', resizeCharts);
});

// Cleanup on page unload
window.addEventListener('beforeunload', function() {
    destroyCharts();
});

// Enhanced calculation functions from original script.js
function calculateAllTimeHighs(data, filteredStartDates) {
    const athData = [];
    
    for (const startPoint of filteredStartDates) {
        const startDate = startPoint.date;
        const startPrice = startPoint.close;
        
        // Check if this price is an all-time high up to this date
        let isATH = true;
        for (const historyPoint of data) {
            if (historyPoint.date < startDate && historyPoint.close >= startPrice) {
                isATH = false;
                break;
            }
        }
        
        athData.push({
            date: startDate,
            close: startPrice,
            isATH: isATH ? 1 : 0
        });
    }
    
    return athData;
}

function calculate52WeekHighsAndLows(data, filteredStartDates) {
    const weeklyData = [];
    
    for (const startPoint of filteredStartDates) {
        const startDate = startPoint.date;
        const startPrice = startPoint.close;
        
        const oneYearBefore = new Date(startDate);
        oneYearBefore.setFullYear(oneYearBefore.getFullYear() - 1);
        
        const relevantData = data.filter(point => 
            point.date >= oneYearBefore && point.date <= startDate
        );
        
        if (relevantData.length === 0) {
            weeklyData.push({
                date: startDate,
                close: startPrice,
                is52WeekHigh: 0,
                is52WeekLow: 0
            });
            continue;
        }
        
        const prices = relevantData.map(point => point.close);
        const maxPrice = Math.max(...prices);
        const minPrice = Math.min(...prices);
        
        const is52WeekHigh = startPrice === maxPrice ? 1 : 0;
        const is52WeekLow = startPrice === minPrice ? 1 : 0;
        
        weeklyData.push({
            date: startDate,
            close: startPrice,
            is52WeekHigh: is52WeekHigh,
            is52WeekLow: is52WeekLow
        });
    }
    
    return weeklyData;
}

function calculateReturnsEnhanced(data, interval, fromDate, toDate) {
    // Be more flexible with start dates - use max of data start and user's fromDate
    const dataStartDate = data.length > 0 ? new Date(Math.min(...data.map(d => d.date))) : fromDate;
    const dataEndDate = data.length > 0 ? new Date(Math.max(...data.map(d => d.date))) : toDate;
    
    // Use effective date range that overlaps with available data
    const effectiveFromDate = new Date(Math.max(fromDate.getTime(), dataStartDate.getTime()));
    const effectiveToDate = new Date(Math.min(toDate.getTime(), dataEndDate.getTime()));
    
    console.log(`Effective date range for returns calculation: ${effectiveFromDate.toDateString()} to ${effectiveToDate.toDateString()}`);
    
    const filteredStartDates = data.filter(item => 
        item.date >= effectiveFromDate && item.date <= effectiveToDate
    );
    
    console.log(`Filtered start dates count: ${filteredStartDates.length}`);
    
    if (filteredStartDates.length === 0) return [];
    
    const returns = [];
    
    // Calculate all-time high data for filtered dates
    const athData = calculateAllTimeHighs(data, filteredStartDates);
    
    // Calculate 52-week high/low data for filtered dates
    const weeklyData = calculate52WeekHighsAndLows(data, filteredStartDates);
    
    // For each start date in the filtered period, calculate return using ALL available data
    for (let i = 0; i < filteredStartDates.length; i++) {
        const startDate = filteredStartDates[i].date;
        const startPrice = filteredStartDates[i].close;
        
        // Calculate the target end date based on interval
        const targetEndDate = getTargetEndDate(startDate, interval);
        
        // Find the nearest date <= targetEndDate using ALL available data
        const endDataPoint = findNearestEndDateInFullData(data, targetEndDate, startDate);
        
        if (i < 5) { // Log first few iterations for debugging
            console.log(`Start: ${startDate.toDateString()}, Target End: ${targetEndDate.toDateString()}, Found End: ${endDataPoint ? endDataPoint.date.toDateString() : 'None'}`);
        }
        
        if (endDataPoint && endDataPoint.date > startDate) {
            const endPrice = endDataPoint.close;
            const returnPct = ((endPrice - startPrice) / startPrice) * 100;
            const period = Math.round((endDataPoint.date - startDate) / (1000 * 60 * 60 * 24));
            
            // Find corresponding ATH data
            const athEntry = athData.find(ath => ath.date.getTime() === startDate.getTime());
            const allTimeHigh = athEntry ? athEntry.isATH : 0;
            
            // Find corresponding 52-week high/low data
            const weeklyEntry = weeklyData.find(weekly => weekly.date.getTime() === startDate.getTime());
            const week52High = weeklyEntry ? weeklyEntry.is52WeekHigh : 0;
            const week52Low = weeklyEntry ? weeklyEntry.is52WeekLow : 0;
            
            returns.push({
                date: startDate,        // For chart: x-axis
                return: returnPct,      // For chart: y-axis
                close: startPrice,      // Start price (same as startPrice)
                endDate: endDataPoint.date,   // End date
                endPrice: endPrice,     // End price
                period: period,         // Period in days
                allTimeHigh: allTimeHigh, // 1 if ATH, 0 if not
                week52High: week52High,   // 1 if 52-week high, 0 if not
                week52Low: week52Low      // 1 if 52-week low, 0 if not
            });
        }
    }
    
    return returns;
}

function calculateStatisticsEnhanced(returns) {
    if (returns.length === 0) return {};
    
    const returnValues = returns.map(r => r.return);
    const sum = returnValues.reduce((a, b) => a + b, 0);
    const mean = sum / returnValues.length;
    
    const squaredDiffs = returnValues.map(r => Math.pow(r - mean, 2));
    const variance = squaredDiffs.reduce((a, b) => a + b, 0) / returnValues.length;
    const stdDev = Math.sqrt(variance);
    
    const sortedReturns = [...returnValues].sort((a, b) => a - b);
    const minReturn = sortedReturns[0];
    const maxReturn = sortedReturns[sortedReturns.length - 1];
    
    // Count positive and negative returns
    const positiveReturns = returnValues.filter(r => r > 0).length;
    const negativeReturns = returnValues.filter(r => r < 0).length;
    const zeroReturns = returnValues.filter(r => r === 0).length;
    
    // Count ATH days
    const athDays = returns.filter(r => r.allTimeHigh === 1).length;
    
    // Count 52-week high/low days
    const week52HighDays = returns.filter(r => r.week52High === 1).length;
    const week52LowDays = returns.filter(r => r.week52Low === 1).length;
    
    // Calculate positive returns during significant price events
    const athReturns = returns.filter(r => r.allTimeHigh === 1);
    const week52HighReturns = returns.filter(r => r.week52High === 1);
    const week52LowReturns = returns.filter(r => r.week52Low === 1);
    
    const athPositiveReturns = athReturns.filter(r => r.return > 0).length;
    const week52HighPositiveReturns = week52HighReturns.filter(r => r.return > 0).length;
    const week52LowPositiveReturns = week52LowReturns.filter(r => r.return > 0).length;
    
    const athPositiveRate = athReturns.length > 0 ? (athPositiveReturns / athReturns.length * 100) : 0;
    const week52HighPositiveRate = week52HighReturns.length > 0 ? (week52HighPositiveReturns / week52HighReturns.length * 100) : 0;
    const week52LowPositiveRate = week52LowReturns.length > 0 ? (week52LowPositiveReturns / week52LowReturns.length * 100) : 0;
    
    // Calculate average period length
    const periods = returns.map(r => r.period || 0);
    const avgPeriod = periods.reduce((a, b) => a + b, 0) / periods.length;
    
    // Calculate cumulative return
    let cumulativeReturn = 1;
    returnValues.forEach(r => {
        cumulativeReturn *= (1 + r / 100);
    });
    const totalReturn = (cumulativeReturn - 1) * 100;
    
    return {
        count: returns.length,
        mean: mean,
        variance: variance,
        minReturn: minReturn,
        maxReturn: maxReturn,
        positiveReturns: positiveReturns,
        negativeReturns: negativeReturns,
        zeroReturns: zeroReturns,
        athDays: athDays,
        week52HighDays: week52HighDays,
        week52LowDays: week52LowDays,
        athPositiveReturns: athPositiveReturns,
        week52HighPositiveReturns: week52HighPositiveReturns,
        week52LowPositiveReturns: week52LowPositiveReturns,
        athPositiveRate: athPositiveRate,
        week52HighPositiveRate: week52HighPositiveRate,
        week52LowPositiveRate: week52LowPositiveRate,
        stdDev: stdDev,
        totalReturn: totalReturn,
        avgPeriod: avgPeriod,
        returns: returns // Keep the returns data for highest return analysis
    };
}

// Enhanced returns chart update function
function updateReturnsChartEnhanced(datasets) {
    if (!returnsChart) {
        console.error('Returns chart not initialized');
        return;
    }
    
    const chartData = datasets.map((dataset, index) => ({
        label: dataset.name,
        data: dataset.data.map(point => ({
            x: point.date,
            y: point.return
        })),
        backgroundColor: `hsl(${index * 360 / datasets.length}, 70%, 60%)`,
        borderColor: `hsl(${index * 360 / datasets.length}, 70%, 50%)`,
        borderWidth: 1,
        pointRadius: 1,
        pointHoverRadius: 3
    }));
    
    returnsChart.data.datasets = chartData;
    returnsChart.options.plugins.title.text = 'Returns Over Time';
    returnsChart.options.scales.x.type = 'time';
    returnsChart.options.scales.x.time = { unit: 'month' };
    returnsChart.update();
}

// Enhanced price chart update function
function updatePriceChartEnhanced(datasets) {
    if (!priceChart) {
        console.error('Price chart not initialized');
        return;
    }
    
    // Convert returns datasets to price data format for the modular chart function
    const stocksData = datasets.map(dataset => ({
        name: dataset.name,
        data: dataset.data.map(point => ({
            date: point.date,
            close: point.close
        }))
    }));
    
    // Use the modular chart function with dual y-axis support
    updatePriceChart(stocksData);
}

// Sophisticated highest return analysis from original script.js
function calculateHighestReturnCounts(statsData) {
    if (statsData.length <= 1) {
        // If only one stock selected, it wins all the time - mark all returns as highest
        statsData.forEach(stat => {
            stat.returns.forEach(returnData => {
                returnData.isHighestReturn = 1;
            });
        });
        return statsData.map(stat => ({ ...stat, highestReturnCount: stat.count }));
    }
    
    // Step 1: Create a map of dates to returns for comparison
    const dateReturnMap = {};
    
    statsData.forEach(stat => {
        stat.returns.forEach(returnData => {
            const dateKey = returnData.date.getTime(); // Use timestamp for consistency
            if (!dateReturnMap[dateKey]) {
                dateReturnMap[dateKey] = [];
            }
            dateReturnMap[dateKey].push({
                stockName: stat.name,
                return: returnData.return,
                returnData: returnData // Reference to original return data
            });
        });
    });
    
    // Step 2: For each date, mark which stocks had the highest return
    Object.keys(dateReturnMap).forEach(dateKey => {
        const returnsForDate = dateReturnMap[dateKey];
        
        // Only process if all selected stocks have data for this date
        if (returnsForDate.length === statsData.length) {
            const maxReturn = Math.max(...returnsForDate.map(r => r.return));
            
            // Mark stocks that achieved the highest return
            returnsForDate.forEach(stockReturn => {
                stockReturn.returnData.isHighestReturn = (stockReturn.return === maxReturn) ? 1 : 0;
            });
        } else {
            // If not all stocks have data, mark all as 0
            returnsForDate.forEach(stockReturn => {
                stockReturn.returnData.isHighestReturn = 0;
            });
        }
    });
    
    // Step 3: Count highest return days and price event coincidences for each stock
    return statsData.map(stat => {
        const highestReturnDays = stat.returns.filter(r => r.isHighestReturn === 1);
        const highestReturnCount = highestReturnDays.length;
        
        // Count individual events (for breakdown display)
        const highestReturnAtATH = highestReturnDays.filter(r => r.allTimeHigh === 1).length;
        const highestReturnAt52WH = highestReturnDays.filter(r => r.week52High === 1).length;
        const highestReturnAt52WL = highestReturnDays.filter(r => r.week52Low === 1).length;
        
        // Count unique days with ANY significant event (no double counting)
        const highestReturnAtSignificantEvents = highestReturnDays.filter(r => 
            r.allTimeHigh === 1 || r.week52High === 1 || r.week52Low === 1
        ).length;
        
        return {
            ...stat,
            highestReturnCount: highestReturnCount,
            highestReturnAtATH: highestReturnAtATH,
            highestReturnAt52WH: highestReturnAt52WH,
            highestReturnAt52WL: highestReturnAt52WL,
            highestReturnAtSignificantEvents: highestReturnAtSignificantEvents
        };
    });
}

// Get interval display name
function getIntervalDisplayName(interval) {
    switch (interval) {
        case 'daily':
            return 'Daily';
        case 'weekly':
            return 'Weekly';
        case 'monthly':
            return 'Monthly';
        case 'yearly':
            return 'Yearly';
        case '3yearly':
            return '3-Year';
        case '5yearly':
            return '5-Year';
        case '10yearly':
            return '10-Year';
        default:
            return interval.charAt(0).toUpperCase() + interval.slice(1);
    }
}

function updateStatisticsEnhanced(statsData) {
    const statsContainer = document.getElementById('stats-table');
    const statsTitle = document.getElementById('stats-title');
    if (!statsContainer) return;
    
    // Update the statistics title with period information
    const intervalText = getIntervalDisplayName(currentAnalysisData?.filters?.interval || 'monthly');
    const fromDate = currentAnalysisData?.filters?.startDate ? new Date(currentAnalysisData.filters.startDate).toLocaleDateString() : '';
    const toDate = currentAnalysisData?.filters?.endDate ? new Date(currentAnalysisData.filters.endDate).toLocaleDateString() : '';
    if (statsTitle) {
        statsTitle.textContent = `${intervalText} Performance Statistics - ${fromDate} to ${toDate}`;
    }
    
    if (statsData.length === 0) {
        statsContainer.innerHTML = '<div class="no-data">No data available for statistics</div>';
        return;
    }
    
    // Calculate highest return counts
    const enhancedStatsData = calculateHighestReturnCounts(statsData);

    // Create table header
    const headerRow = `
        <tr>
            <th class="metric-header">Metric</th>
            ${enhancedStatsData.map(stat => `<th class="stock-header">${stat.name}</th>`).join('')}
        </tr>
    `;

    // Calculate total common dates for percentage calculation
    const totalCommonDates = enhancedStatsData.length > 1 ? 
        enhancedStatsData.reduce((sum, stat) => sum + stat.highestReturnCount, 0) : 
        enhancedStatsData[0]?.count || 0;

    // Create table rows for each metric
    const metricsRows = [
        {
            label: 'Returns Calculated',
            getValue: (stat) => stat.count.toString(),
            getClass: () => ''
        },
        {
            label: 'Average Return (%)',
            getValue: (stat) => stat.mean.toFixed(2),
            getClass: (stat) => stat.mean >= 0 ? 'positive' : 'negative'
        },
        {
            label: 'Standard Deviation (%)',
            getValue: (stat) => stat.stdDev.toFixed(2),
            getClass: () => ''
        },
        {
            label: 'Min Return (%)',
            getValue: (stat) => stat.minReturn.toFixed(2),
            getClass: (stat) => stat.minReturn >= 0 ? 'positive' : 'negative'
        },
        {
            label: 'Max Return (%)',
            getValue: (stat) => stat.maxReturn.toFixed(2),
            getClass: (stat) => stat.maxReturn >= 0 ? 'positive' : 'negative'
        },
        {
            label: 'Positive Returns',
            getValue: (stat) => {
                const positivePercent = ((stat.positiveReturns / stat.count) * 100).toFixed(1);
                return `${stat.positiveReturns} (${positivePercent}%)`;
            },
            getClass: () => 'positive'
        },
        {
            label: 'Negative Returns',
            getValue: (stat) => {
                const negativePercent = ((stat.negativeReturns / stat.count) * 100).toFixed(1);
                return `${stat.negativeReturns} (${negativePercent}%)`;
            },
            getClass: () => 'negative'
        },
        {
            label: 'Times Highest Return',
            getValue: (stat) => {
                if (enhancedStatsData.length <= 1) {
                    return `${stat.highestReturnCount} (100.0%)`;
                }
                const percentage = totalCommonDates > 0 ? 
                    ((stat.highestReturnCount / totalCommonDates) * 100).toFixed(1) : 
                    '0.0';
                return `${stat.highestReturnCount} (${percentage}%)`;
            },
            getClass: () => 'highlight'
        },
        {
            label: 'Highest Returns @ Key Events',
            getValue: (stat) => {
                if (stat.highestReturnCount === 0) return 'N/A';
                const percentage = ((stat.highestReturnAtSignificantEvents / stat.highestReturnCount) * 100).toFixed(1);
                return `${stat.highestReturnAtSignificantEvents}/${stat.highestReturnCount} (${percentage}%) [ATH:${stat.highestReturnAtATH}, 52WH:${stat.highestReturnAt52WH}, 52WL:${stat.highestReturnAt52WL}]`;
            },
            getClass: (stat) => {
                if (stat.highestReturnCount === 0) return '';
                const percentage = (stat.highestReturnAtSignificantEvents / stat.highestReturnCount) * 100;
                return percentage >= 30 ? 'highlight' : '';
            }
        },
        {
            label: 'All Time High Days',
            getValue: (stat) => {
                const athPercentage = ((stat.athDays / stat.count) * 100).toFixed(1);
                return `${stat.athDays} (${athPercentage}%)`;
            },
            getClass: () => 'highlight'
        },
        {
            label: '52 Week High Days',
            getValue: (stat) => {
                const week52HighPercentage = ((stat.week52HighDays / stat.count) * 100).toFixed(1);
                return `${stat.week52HighDays} (${week52HighPercentage}%)`;
            },
            getClass: () => 'highlight'
        },
        {
            label: '52 Week Low Days',
            getValue: (stat) => {
                const week52LowPercentage = ((stat.week52LowDays / stat.count) * 100).toFixed(1);
                return `${stat.week52LowDays} (${week52LowPercentage}%)`;
            },
            getClass: () => 'negative'
        },
        {
            label: 'Positive Returns @ ATH',
            getValue: (stat) => {
                if (stat.athDays === 0) return 'N/A';
                return `${stat.athPositiveReturns}/${stat.athDays} (${stat.athPositiveRate.toFixed(1)}%)`;
            },
            getClass: (stat) => stat.athPositiveRate >= 50 ? 'positive' : 'negative'
        },
        {
            label: 'Positive Returns @ 52W High',
            getValue: (stat) => {
                if (stat.week52HighDays === 0) return 'N/A';
                return `${stat.week52HighPositiveReturns}/${stat.week52HighDays} (${stat.week52HighPositiveRate.toFixed(1)}%)`;
            },
            getClass: (stat) => stat.week52HighPositiveRate >= 50 ? 'positive' : 'negative'
        },
        {
            label: 'Positive Returns @ 52W Low',
            getValue: (stat) => {
                if (stat.week52LowDays === 0) return 'N/A';
                return `${stat.week52LowPositiveReturns}/${stat.week52LowDays} (${stat.week52LowPositiveRate.toFixed(1)}%)`;
            },
            getClass: (stat) => stat.week52LowPositiveRate >= 50 ? 'positive' : 'negative'
        }
    ];

    const tableRows = metricsRows.map(metric => `
        <tr>
            <td class="metric-label">${metric.label}</td>
            ${enhancedStatsData.map(stat => `
                <td class="metric-value ${metric.getClass(stat)}">${metric.getValue(stat)}</td>
            `).join('')}
        </tr>
    `).join('');

    const tableHtml = `
        <div class="stats-table-container">
            <table class="stats-comparison-table">
                <thead>
                    ${headerRow}
                </thead>
                <tbody>
                    ${tableRows}
                </tbody>
            </table>
        </div>
    `;
    
    statsContainer.innerHTML = tableHtml;
}

function updateDetailsStockOptions() {
    const detailsStockSelect = document.getElementById('details-stock-select');
    if (!detailsStockSelect) return;
    
    // Clear existing options except the first one
    detailsStockSelect.innerHTML = '<option value="">Select a stock...</option>';
    
    // Add options for each stock that has data
    Object.keys(detailedReturnsData).forEach(stockId => {
        const stock = currentAnalysisData?.filters?.stocks?.find(s => s.id === stockId);
        if (stock) {
            const option = document.createElement('option');
            option.value = stockId;
            option.textContent = stock.name;
            detailsStockSelect.appendChild(option);
        }
    });
    
    // Add event listener for stock selection
    detailsStockSelect.addEventListener('change', function() {
        if (this.value) {
            showDetailsTable(this.value);
        } else {
            hideDetailsTable();
        }
    });
}

function showDetailsTable(stockId) {
    const detailsTableContainer = document.getElementById('details-table-container');
    if (!detailsTableContainer) return;
    
    const returns = detailedReturnsData[stockId];
    if (!returns) return;
    
    currentTableData = returns;
    filteredTableData = [...returns];
    currentPage = 1;
    
    detailsTableContainer.style.display = 'block';
    renderDetailsTable();
}

function hideDetailsTable() {
    const detailsTableContainer = document.getElementById('details-table-container');
    if (detailsTableContainer) {
        detailsTableContainer.style.display = 'none';
    }
}

function setupTableControls() {
    // Table search
    const tableSearch = document.getElementById('table-search');
    if (tableSearch) {
        tableSearch.addEventListener('input', handleTableSearch);
    }
    
    // Return filter
    const returnFilter = document.getElementById('return-filter');
    if (returnFilter) {
        returnFilter.addEventListener('change', handleTableFilter);
    }
    
    // Event filter
    const eventFilter = document.getElementById('event-filter');
    if (eventFilter) {
        eventFilter.addEventListener('change', handleTableFilter);
    }
    
    // Rows per page
    const rowsPerPageSelect = document.getElementById('rows-per-page');
    if (rowsPerPageSelect) {
        rowsPerPageSelect.addEventListener('change', handleRowsPerPageChange);
    }
    
    // Pagination buttons
    const firstPageBtn = document.getElementById('first-page');
    const prevPageBtn = document.getElementById('prev-page');
    const nextPageBtn = document.getElementById('next-page');
    const lastPageBtn = document.getElementById('last-page');
    
    if (firstPageBtn) firstPageBtn.addEventListener('click', () => goToPage(1));
    if (prevPageBtn) prevPageBtn.addEventListener('click', () => goToPage(currentPage - 1));
    if (nextPageBtn) nextPageBtn.addEventListener('click', () => goToPage(currentPage + 1));
    if (lastPageBtn) lastPageBtn.addEventListener('click', () => {
        const totalPages = Math.ceil(filteredTableData.length / rowsPerPage);
        goToPage(totalPages);
    });
}

function handleTableSearch() {
    // Implementation for table search
    applyFilters();
}

function handleTableFilter() {
    // Implementation for table filtering
    applyFilters();
}

function handleRowsPerPageChange() {
    const rowsPerPageSelect = document.getElementById('rows-per-page');
    rowsPerPage = rowsPerPageSelect.value === 'all' ? filteredTableData.length : parseInt(rowsPerPageSelect.value);
    currentPage = 1;
    renderDetailsTable();
}

function applyFilters() {
    // Apply search and filter logic
    filteredTableData = [...currentTableData];
    currentPage = 1;
    renderDetailsTable();
}

function goToPage(page) {
    const totalPages = Math.ceil(filteredTableData.length / rowsPerPage);
    if (page >= 1 && page <= totalPages) {
        currentPage = page;
        renderDetailsTable();
    }
}

function renderDetailsTable() {
    const detailsTable = document.getElementById('details-table');
    if (!detailsTable) return;
    
    const totalRows = filteredTableData.length;
    const totalPages = Math.ceil(totalRows / rowsPerPage);
    const startIndex = (currentPage - 1) * rowsPerPage;
    const endIndex = Math.min(startIndex + rowsPerPage, totalRows);
    const pageData = filteredTableData.slice(startIndex, endIndex);
    
    const tableHtml = `
        <div class="details-table">
            <table class="details-data-table">
                <thead>
                    <tr>
                        <th class="date-col">Start Date</th>
                        <th class="date-col">End Date</th>
                        <th class="price-col">Start Price</th>
                        <th class="price-col">End Price</th>
                        <th class="return-col">Return (%)</th>
                        <th class="indicator-col">All Time High</th>
                        <th class="indicator-col">52W High</th>
                        <th class="indicator-col">52W Low</th>
                    </tr>
                </thead>
                <tbody>
                    ${pageData.map(row => {
                        const returnClass = row.return > 0 ? 'return-positive' : 
                                          row.return < 0 ? 'return-negative' : 'return-zero';
                        
                        const athIndicator = row.allTimeHigh === 1 ? '✓' : '';
                        const week52HighIndicator = row.week52High === 1 ? '✓' : '';
                        const week52LowIndicator = row.week52Low === 1 ? '✓' : '';
                        
                        return `
                            <tr>
                                <td class="date-col">${new Date(row.date).toLocaleDateString()}</td>
                                <td class="date-col">${new Date(row.endDate).toLocaleDateString()}</td>
                                <td class="price-col">${row.close.toFixed(2)}</td>
                                <td class="price-col">${row.endPrice.toFixed(2)}</td>
                                <td class="return-col ${returnClass}">${row.return.toFixed(2)}%</td>
                                <td class="indicator-col">${athIndicator}</td>
                                <td class="indicator-col">${week52HighIndicator}</td>
                                <td class="indicator-col">${week52LowIndicator}</td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>
    `;
    
    detailsTable.innerHTML = tableHtml;
    updatePaginationControls(totalRows, totalPages);
}

function updatePaginationControls(totalRows, totalPages) {
    const tableInfo = document.getElementById('table-info-text');
    const pageInfo = document.getElementById('page-info');
    const firstPageBtn = document.getElementById('first-page');
    const prevPageBtn = document.getElementById('prev-page');
    const nextPageBtn = document.getElementById('next-page');
    const lastPageBtn = document.getElementById('last-page');
    
    if (tableInfo) {
        const startRow = totalRows === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
        const endRow = Math.min(currentPage * rowsPerPage, totalRows);
        tableInfo.textContent = `Showing ${startRow}-${endRow} of ${totalRows} rows`;
    }
    
    if (pageInfo) {
        pageInfo.textContent = `Page ${currentPage} of ${totalPages || 1}`;
    }
    
    if (firstPageBtn) firstPageBtn.disabled = currentPage === 1;
    if (prevPageBtn) prevPageBtn.disabled = currentPage === 1;
    if (nextPageBtn) nextPageBtn.disabled = currentPage === totalPages || totalPages === 0;
    if (lastPageBtn) lastPageBtn.disabled = currentPage === totalPages || totalPages === 0;
}

// Export functions for use in other modules or testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        initializeAnalysis,
        calculateReturnsEnhanced,
        calculateStatisticsEnhanced,
        exportAnalysisData
    };
} 